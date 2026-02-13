import { useState, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useGoogleLogin } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/otp-input";
import { SuccessModal } from "@/components/success-modal";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { Phone, Mail, ArrowLeft, User, Loader2, Camera, ImagePlus } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/contexts/auth-context";
import appScreenshot from "@assets/Img_1770635774306.png";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const hasGoogleAuth = !!GOOGLE_CLIENT_ID;

type LoginStep =
  | "welcome"
  | "phone"
  | "phone-otp"
  | "email"
  | "email-otp"
  | "name"
  | "alt-contact"
  | "alt-otp"
  | "profile-photo"
  | "success";

const TEST_OTP = "1234";

interface GoogleLoginButtonProps {
  onSuccess: (userInfo: { email: string; name?: string }) => void;
  onError: () => void;
  disabled?: boolean;
}

function GoogleLoginButton({ onSuccess, onError, disabled }: GoogleLoginButtonProps) {
  const [loading, setLoading] = useState(false);

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      try {
        const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        const userInfo = await userInfoRes.json();
        onSuccess(userInfo);
      } catch {
        onError();
      } finally {
        setLoading(false);
      }
    },
    onError: () => {
      onError();
    },
  });

  return (
    <ActionButton
      variant="dark"
      onClick={() => googleLogin()}
      disabled={disabled}
      loading={loading}
      className="font-bold"
      data-testid="button-google"
    >
      <SiGoogle className="h-[18px] w-[18px] mr-2" />
      Continue with Google
    </ActionButton>
  );
}

export default function Login() {
  const [, setLocation] = useLocation();
  const { login: authLogin } = useAuth();

  const [step, setStep] = useState<LoginStep>("welcome");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [isNewUser, setIsNewUser] = useState(false);
  const [googleUser, setGoogleUser] = useState<{ email?: string; name?: string } | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const sheetRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);
  const currentTranslateY = useRef(0);
  const isDragging = useRef(false);

  const handleSheetTouchStart = useCallback((e: React.TouchEvent) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const scrollTop = sheet.querySelector('.overflow-y-auto')?.scrollTop || 0;
    if (scrollTop > 0) return;
    touchStartY.current = e.touches[0].clientY;
    isDragging.current = true;
    sheet.style.transition = 'none';
  }, []);

  const handleSheetTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging.current || !sheetRef.current) return;
    const deltaY = e.touches[0].clientY - touchStartY.current;
    const maxPull = 40;
    const dampened = deltaY > 0
      ? maxPull * (1 - Math.exp(-deltaY / 120))
      : -maxPull * (1 - Math.exp(deltaY / 120));
    currentTranslateY.current = dampened;
    sheetRef.current.style.transform = `translateY(${dampened}px)`;
  }, []);

  const handleSheetTouchEnd = useCallback(() => {
    if (!isDragging.current || !sheetRef.current) return;
    isDragging.current = false;
    sheetRef.current.style.transition = 'transform 0.5s cubic-bezier(0.25, 1.5, 0.5, 1)';
    sheetRef.current.style.transform = 'translateY(0px)';
    currentTranslateY.current = 0;
  }, []);

  const checkUserMutation = useMutation({
    mutationFn: async (data: { type: "phone" | "email"; value: string }) => {
      const res = await apiRequest("POST", "/api/auth/check-user", data);
      return res.json();
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: { phone?: string; email?: string; fullName: string }) => {
      const res = await apiRequest("POST", "/api/app-users", data);
      return res.json();
    },
  });


  const handlePhoneSubmit = async () => {
    if (!phoneNumber.trim()) {
      setError("Please enter your phone number");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const result = await checkUserMutation.mutateAsync({ type: "phone", value: phoneNumber });
      setIsNewUser(!result.exists);
      setStep("phone-otp");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneOtpComplete = useCallback(
    async (code: string) => {
      if (code !== TEST_OTP) {
        setError("Invalid code. Use 1234 for demo.");
        return;
      }

      setError("");
      setIsLoading(true);

      try {
        if (isNewUser) {
          setStep("name");
        } else {
          const result = await checkUserMutation.mutateAsync({ type: "phone", value: phoneNumber });
          if (result.userId) {
            await authLogin(result.userId);
            setSuccessMessage("Welcome back! You're all set.");
            setStep("success");
          }
        }
      } catch {
        setError("Something went wrong. Please try again.");
      } finally {
        setIsLoading(false);
        setOtp("");
      }
    },
    [isNewUser, phoneNumber, checkUserMutation, authLogin]
  );

  const handlePhoneOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    handlePhoneOtpComplete(otp);
  };

  const handleEmailSubmit = async () => {
    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const result = await checkUserMutation.mutateAsync({ type: "email", value: email });
      setIsNewUser(!result.exists);
      setStep("email-otp");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailOtpComplete = useCallback(
    async (code: string) => {
      if (code !== TEST_OTP) {
        setError("Invalid code. Use 1234 for demo.");
        return;
      }

      setError("");
      setIsLoading(true);

      try {
        if (isNewUser) {
          setStep("name");
        } else {
          const result = await checkUserMutation.mutateAsync({ type: "email", value: email });
          if (result.userId) {
            await authLogin(result.userId);
            setSuccessMessage("Welcome back! You're all set.");
            setStep("success");
          }
        }
      } catch {
        setError("Something went wrong. Please try again.");
      } finally {
        setIsLoading(false);
        setOtp("");
      }
    },
    [isNewUser, email, checkUserMutation, authLogin]
  );

  const handleEmailOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    handleEmailOtpComplete(otp);
  };

  const handleNameSubmit = () => {
    if (!fullName.trim()) {
      setError("Please enter your full name");
      return;
    }
    setError("");
    setStep("alt-contact");
  };

  const handleAltContactSubmit = async () => {
    const startedWithPhone = phoneNumber && !googleUser;
    const altValue = startedWithPhone ? email : phoneNumber;

    if (!altValue.trim()) {
      setError(startedWithPhone ? "Please enter your email" : "Please enter your phone number");
      return;
    }

    setError("");
    setStep("alt-otp");
  };

  const handleAltOtpComplete = useCallback(
    async (code: string) => {
      if (code !== TEST_OTP) {
        setError("Invalid code. Use 1234 for demo.");
        return;
      }

      setError("");
      setIsLoading(true);

      try {
        const userData = {
          phone: phoneNumber || undefined,
          email: email || undefined,
          fullName: fullName,
          phoneVerified: !!phoneNumber,
          emailVerified: !!email,
        };

        const newUser = await createUserMutation.mutateAsync(userData);
        await authLogin(newUser.id);
        setStep("profile-photo");
      } catch {
        setError("Failed to create account. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [phoneNumber, email, fullName, createUserMutation, authLogin]
  );

  const handleAltOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    handleAltOtpComplete(otp);
  };

  const handleGoogleSuccess = async (userInfo: { email: string; name?: string }) => {
    setIsLoading(true);
    try {
      const checkResult = await checkUserMutation.mutateAsync({
        type: "email",
        value: userInfo.email,
      });

      if (checkResult.exists && checkResult.userId) {
        await authLogin(checkResult.userId);
        setSuccessMessage("Welcome back! You're all set.");
        setStep("success");
      } else {
        setGoogleUser({ email: userInfo.email, name: userInfo.name });
        setEmail(userInfo.email || "");
        setFullName(userInfo.name || "");
        setIsNewUser(true);

        if (!userInfo.name) {
          setStep("name");
        } else {
          setStep("alt-contact");
        }
      }
    } catch {
      setError("Google login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google login failed. Please try again.");
  };

  const handlePhotoSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be under 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProfilePhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handlePhotoUpload = useCallback(async () => {
    if (!profilePhoto) {
      setSuccessMessage("Your account is ready. Let's get started!");
      setStep("success");
      return;
    }

    setIsUploadingPhoto(true);
    try {
      await apiRequest("POST", "/api/profile/photo", { photo: profilePhoto });
      setSuccessMessage("Your account is ready. Let's get started!");
      setStep("success");
    } catch {
      setSuccessMessage("Your account is ready. Let's get started!");
      setStep("success");
    } finally {
      setIsUploadingPhoto(false);
    }
  }, [profilePhoto]);

  const handlePhotoSkip = useCallback(() => {
    setSuccessMessage("Your account is ready. Let's get started!");
    setStep("success");
  }, []);

  const handleSuccessClose = () => {
    setLocation("/");
  };

  const goBack = () => {
    setError("");
    setOtp("");

    switch (step) {
      case "phone":
        setStep("welcome");
        break;
      case "phone-otp":
        setStep("phone");
        break;
      case "email":
        setStep("welcome");
        break;
      case "email-otp":
        setStep("email");
        break;
      case "name":
        if (googleUser) {
          setGoogleUser(null);
          setStep("welcome");
        } else if (email && !phoneNumber) {
          setStep("email-otp");
        } else {
          setStep("phone-otp");
        }
        break;
      case "alt-contact":
        setStep("name");
        break;
      case "alt-otp":
        setStep("alt-contact");
        break;
    }
  };

  const needsPhone = googleUser || (email && !phoneNumber);

  return (
    <>
      {step === "welcome" && (
        <div className="h-screen relative flex flex-col overflow-hidden" data-testid="welcome-screen">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${appScreenshot})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/70" />

          <div className="relative flex-1 min-h-0" />

          <div
            ref={sheetRef}
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            className="relative bg-background rounded-t-3xl shrink-0 max-h-[75vh] flex flex-col will-change-transform"
            style={{ transform: 'translateY(0px)' }}
            data-testid="welcome-bottom-sheet"
          >
            <div className="overflow-y-auto px-6 pt-8 pb-6 space-y-5">
            <div className="w-10 h-1 bg-muted-foreground/30 rounded-full mx-auto" />

            <div className="text-center space-y-1">
              <h1 className="text-2xl font-bold tracking-tight" data-testid="text-welcome-title">
                Manage your routes
              </h1>
              <p className="text-muted-foreground text-sm" data-testid="text-welcome-description">
                Smart scheduling for pickups and drop-offs
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-3">
                <ActionButton
                  variant="light"
                  fullWidth={false}
                  onClick={() => { setError(""); setStep("phone"); }}
                  disabled={isLoading}
                  className="flex-1"
                  data-testid="button-enter-phone"
                >
                  Phone
                </ActionButton>
                <ActionButton
                  variant="dark"
                  fullWidth={false}
                  onClick={() => { setError(""); setStep("email"); }}
                  disabled={isLoading}
                  className="flex-1 font-bold"
                  data-testid="button-continue-email"
                >
                  Email
                </ActionButton>
              </div>

              {hasGoogleAuth ? (
                <GoogleLoginButton
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  disabled={isLoading}
                />
              ) : (
                <ActionButton
                  variant="dark"
                  disabled
                  className="font-bold"
                  data-testid="button-google"
                >
                  <SiGoogle className="h-[18px] w-[18px] mr-2" />
                  Continue with Google
                </ActionButton>
              )}
            </div>

            <p className="text-xs text-muted-foreground text-center" data-testid="text-terms">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
            </div>
            <div className="bg-background h-[200px] shrink-0" />
          </div>
        </div>
      )}

      {step !== "welcome" && (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8">
          {step === "phone" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-phone-title">
                    Enter your phone number
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-phone-description">
                    We'll send you a verification code
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phone-entry" className="text-sm font-medium">
                    Phone number
                  </Label>
                  <ActionInput
                    id="phone-entry"
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handlePhoneSubmit()}
                    icon={<Phone className="h-5 w-5" />}
                    autoFocus
                    data-testid="input-phone"
                  />
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <ActionButton
                  variant="dark"
                  onClick={handlePhoneSubmit}
                  disabled={isLoading}
                  loading={isLoading}
                  data-testid="button-send-code"
                >
                  Send verification code
                </ActionButton>

                <div className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => { setError(""); setPhoneNumber(""); setStep("email"); }}
                    className="text-sm text-muted-foreground"
                    data-testid="button-switch-email"
                  >
                    <Mail className="h-4 w-4 mr-1" />
                    Use email instead
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === "email" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-email-title">
                    Enter your email
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-email-description">
                    We'll send you a verification code
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email address
                  </Label>
                  <ActionInput
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleEmailSubmit()}
                    icon={<Mail className="h-5 w-5" />}
                    autoFocus
                    data-testid="input-email"
                  />
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <ActionButton
                  variant="dark"
                  onClick={handleEmailSubmit}
                  disabled={isLoading}
                  loading={isLoading}
                  data-testid="button-send-code"
                >
                  Send verification code
                </ActionButton>

                <div className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => { setError(""); setEmail(""); setStep("phone"); }}
                    className="text-sm text-muted-foreground"
                    data-testid="button-switch-phone"
                  >
                    <Phone className="h-4 w-4 mr-1" />
                    Use phone instead
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === "phone-otp" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-otp-title">
                    Code Verification
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-otp-description">
                    Enter the 4-digit code sent to{" "}
                    <span className="font-medium text-foreground">{phoneNumber}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  onComplete={handlePhoneOtpComplete}
                  disabled={isLoading}
                />

                <div className="text-center">
                  <p className="text-xs text-muted-foreground" data-testid="text-demo-code">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && <p className="text-sm text-destructive text-center" data-testid="text-error">{error}</p>}

                <ActionButton
                  variant="dark"
                  onClick={handlePhoneOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  loading={isLoading}
                  data-testid="button-verify"
                >
                  Verify
                </ActionButton>

                <Button
                  variant="ghost"
                  className="w-full text-sm text-muted-foreground"
                  data-testid="button-resend-code"
                >
                  Didn't receive the code? <span className="font-medium text-foreground ml-1">Resend</span>
                </Button>
              </div>
            </>
          )}

          {step === "email-otp" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-otp-title">
                    Code Verification
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-otp-description">
                    Enter the 4-digit code sent to{" "}
                    <span className="font-medium text-foreground">{email}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  onComplete={handleEmailOtpComplete}
                  disabled={isLoading}
                />

                <div className="text-center">
                  <p className="text-xs text-muted-foreground" data-testid="text-demo-code">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && <p className="text-sm text-destructive text-center" data-testid="text-error">{error}</p>}

                <ActionButton
                  variant="dark"
                  onClick={handleEmailOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  loading={isLoading}
                  data-testid="button-verify"
                >
                  Verify
                </ActionButton>

                <Button
                  variant="ghost"
                  className="w-full text-sm text-muted-foreground"
                  data-testid="button-resend-code"
                >
                  Didn't receive the code? <span className="font-medium text-foreground ml-1">Resend</span>
                </Button>
              </div>
            </>
          )}

          {step === "name" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                    <User className="h-7 w-7 text-primary" />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-name-title">
                    What's your name?
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-name-description">Let us know how to address you</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">
                    Full name
                  </Label>
                  <ActionInput
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleNameSubmit()}
                    autoFocus
                    data-testid="input-name"
                  />
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <ActionButton
                  variant="dark"
                  onClick={handleNameSubmit}
                  data-testid="button-continue"
                >
                  Continue
                </ActionButton>
              </div>
            </>
          )}

          {step === "alt-contact" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                    {needsPhone ? <Phone className="h-7 w-7 text-primary" /> : <Mail className="h-7 w-7 text-primary" />}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-alt-contact-title">
                    {needsPhone ? "Add your phone number" : "Add your email"}
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-alt-contact-description">For account recovery and notifications</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="alt-contact" className="text-sm font-medium">
                    {needsPhone ? "Phone number" : "Email address"}
                  </Label>
                  {needsPhone ? (
                    <ActionInput
                      id="alt-contact"
                      type="tel"
                      placeholder="(555) 123-4567"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAltContactSubmit()}
                      icon={<Phone className="h-5 w-5" />}
                      autoFocus
                      data-testid="input-alt-contact"
                    />
                  ) : (
                    <ActionInput
                      id="alt-contact"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAltContactSubmit()}
                      icon={<Mail className="h-5 w-5" />}
                      autoFocus
                      data-testid="input-alt-contact"
                    />
                  )}
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <ActionButton
                  variant="dark"
                  onClick={handleAltContactSubmit}
                  data-testid="button-send-code"
                >
                  Send verification code
                </ActionButton>
              </div>
            </>
          )}

          {step === "alt-otp" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-otp-title">
                    Code Verification
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-otp-description">
                    Enter the 4-digit code sent to{" "}
                    <span className="font-medium text-foreground">
                      {needsPhone ? phoneNumber : email}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  onComplete={handleAltOtpComplete}
                  disabled={isLoading}
                />

                <div className="text-center">
                  <p className="text-xs text-muted-foreground" data-testid="text-demo-code">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && <p className="text-sm text-destructive text-center" data-testid="text-error">{error}</p>}

                <ActionButton
                  variant="dark"
                  onClick={handleAltOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  loading={isLoading}
                  data-testid="button-complete"
                >
                  Complete setup
                </ActionButton>

                <Button
                  variant="ghost"
                  className="w-full text-sm text-muted-foreground"
                  data-testid="button-resend-code"
                >
                  Didn't receive the code? <span className="font-medium text-foreground ml-1">Resend</span>
                </Button>
              </div>
            </>
          )}

          {step === "profile-photo" && (
            <>
              <div className="space-y-2 text-center pt-4">
                <h1 className="text-2xl font-bold tracking-tight" data-testid="text-photo-title">
                  Add a Profile Photo
                </h1>
                <p className="text-muted-foreground text-sm" data-testid="text-photo-description">
                  Help others recognize you. This is optional.
                </p>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center space-y-8">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoSelect}
                  data-testid="input-photo-file"
                />

                <button
                  onClick={() => photoInputRef.current?.click()}
                  className="relative w-40 h-40 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center overflow-hidden transition-all hover:border-muted-foreground/50 focus:outline-none"
                  data-testid="button-photo-select"
                >
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                        <Camera className="w-7 h-7" />
                      </div>
                      <span className="text-xs font-medium">Tap to upload</span>
                    </div>
                  )}
                  {profilePhoto && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <Camera className="w-8 h-8 text-white" />
                    </div>
                  )}
                </button>

                {profilePhoto && (
                  <button
                    onClick={() => setProfilePhoto(null)}
                    className="text-sm text-muted-foreground underline underline-offset-2"
                    data-testid="button-remove-photo"
                  >
                    Remove photo
                  </button>
                )}

                {error && <p className="text-sm text-destructive text-center" data-testid="text-error">{error}</p>}
              </div>

              <div className="space-y-3 pb-2">
                <ActionButton
                  variant="dark"
                  onClick={handlePhotoUpload}
                  loading={isUploadingPhoto}
                  disabled={isUploadingPhoto}
                  data-testid="button-save-photo"
                >
                  {profilePhoto ? (
                    <>
                      <ImagePlus className="w-5 h-5 mr-2" />
                      Save Photo & Continue
                    </>
                  ) : (
                    "Continue without photo"
                  )}
                </ActionButton>

                {profilePhoto && (
                  <button
                    onClick={handlePhotoSkip}
                    className="w-full text-center text-sm text-muted-foreground py-2"
                    data-testid="button-skip-photo"
                  >
                    Skip for now
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="p-6 text-center">
        <p className="text-xs text-muted-foreground" data-testid="text-terms">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>

      <SuccessModal
        open={step === "success"}
        onClose={handleSuccessClose}
        title={isNewUser ? "Account Created!" : "Verification Success"}
        message={successMessage}
        buttonText={isNewUser ? "Get Started" : "Continue"}
      />
    </div>
      )}
    </>
  );
}
