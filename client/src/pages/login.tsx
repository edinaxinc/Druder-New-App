import { useState } from "react";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth-context";
import { Phone, Mail, ArrowRight, ArrowLeft, Check, Shield, User, Loader2 } from "lucide-react";

type LoginMethod = "phone" | "email";
type WizardStep = "contact" | "otp" | "register-name" | "register-alt-contact" | "register-alt-otp";

const TEST_OTP = "1234";

export default function Login() {
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("phone");
  const [step, setStep] = useState<WizardStep>("contact");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [altContact, setAltContact] = useState("");
  const [altOtp, setAltOtp] = useState("");
  
  const [isNewUser, setIsNewUser] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  const contactValue = loginMethod === "phone" ? phoneNumber : email;

  const handleContactSubmit = async () => {
    if (!contactValue.trim()) {
      setError(loginMethod === "phone" ? "Please enter your phone number" : "Please enter your email");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      const response = await fetch("/api/auth/check-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: loginMethod,
          value: contactValue.trim(),
        }),
      });
      
      const data = await response.json();
      
      if (data.exists) {
        setIsNewUser(false);
        setPendingUserId(data.userId);
        setStep("otp");
      } else {
        setIsNewUser(true);
        setStep("otp");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (otp !== TEST_OTP) {
      setError("Invalid verification code. Use 1234 for testing.");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      if (isNewUser) {
        setStep("register-name");
      } else if (pendingUserId) {
        const response = await fetch(`/api/app-users/${pendingUserId}`);
        if (response.ok) {
          const user = await response.json();
          login(user);
          setLocation("/");
        }
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNameSubmit = () => {
    if (!fullName.trim()) {
      setError("Please enter your full name");
      return;
    }
    setError("");
    setStep("register-alt-contact");
  };

  const handleAltContactSubmit = () => {
    const altType = loginMethod === "phone" ? "email" : "phone";
    if (!altContact.trim()) {
      setError(altType === "phone" ? "Please enter your phone number" : "Please enter your email");
      return;
    }
    setError("");
    setStep("register-alt-otp");
  };

  const handleAltOtpSubmit = async () => {
    if (altOtp !== TEST_OTP) {
      setError("Invalid verification code. Use 1234 for testing.");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      const response = await fetch("/api/app-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: loginMethod === "phone" ? phoneNumber.trim() : altContact.trim(),
          email: loginMethod === "email" ? email.trim() : altContact.trim(),
          fullName: fullName.trim(),
          phoneVerified: true,
          emailVerified: true,
        }),
      });
      
      if (response.ok) {
        const user = await response.json();
        login(user);
        setLocation("/");
      } else {
        const err = await response.json();
        setError(err.message || "Failed to create account");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    setError("");
    if (step === "otp") {
      setStep("contact");
      setOtp("");
    } else if (step === "register-name") {
      setStep("otp");
    } else if (step === "register-alt-contact") {
      setStep("register-name");
    } else if (step === "register-alt-otp") {
      setStep("register-alt-contact");
      setAltOtp("");
    }
  };

  const getStepNumber = (): number => {
    if (step === "contact") return 1;
    if (step === "otp") return 2;
    if (step === "register-name") return 3;
    if (step === "register-alt-contact") return 4;
    if (step === "register-alt-otp") return 5;
    return 1;
  };

  const getTotalSteps = (): number => {
    return isNewUser ? 5 : 2;
  };

  return (
    <div className="min-h-screen flex flex-col bg-background px-4 py-8">
      <div className="flex-1 flex flex-col items-center justify-center max-w-md mx-auto w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Route Manager</h1>
          <p className="text-muted-foreground">Manage your pickup and drop-off routes</p>
        </div>

        <Card className="w-full p-6">
          {step !== "contact" && (
            <button
              onClick={handleBack}
              className="flex items-center gap-2 text-muted-foreground mb-4 hover:text-foreground transition-colors"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          )}

          <div className="flex items-center gap-2 mb-6">
            <div className="text-sm text-muted-foreground">
              Step {getStepNumber()} of {getTotalSteps()}
            </div>
            <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${(getStepNumber() / getTotalSteps()) * 100}%` }}
              />
            </div>
          </div>

          {step === "contact" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-1">Welcome back</h2>
                <p className="text-sm text-muted-foreground">Sign in with your phone or email</p>
              </div>

              <div className="flex gap-2 p-1 bg-muted rounded-lg">
                <button
                  onClick={() => {
                    setLoginMethod("phone");
                    setError("");
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    loginMethod === "phone" 
                      ? "bg-background shadow text-foreground" 
                      : "text-muted-foreground"
                  }`}
                  data-testid="tab-phone"
                >
                  <Phone className="h-4 w-4" />
                  Phone
                </button>
                <button
                  onClick={() => {
                    setLoginMethod("email");
                    setError("");
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    loginMethod === "email" 
                      ? "bg-background shadow text-foreground" 
                      : "text-muted-foreground"
                  }`}
                  data-testid="tab-email"
                >
                  <Mail className="h-4 w-4" />
                  Email
                </button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-input">
                  {loginMethod === "phone" ? "Phone Number" : "Email Address"}
                </Label>
                {loginMethod === "phone" ? (
                  <Input
                    id="contact-input"
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="h-12 text-lg"
                    data-testid="input-phone"
                  />
                ) : (
                  <Input
                    id="contact-input"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 text-lg"
                    data-testid="input-email"
                  />
                )}
              </div>

              {error && (
                <p className="text-sm text-destructive" data-testid="text-error">{error}</p>
              )}

              <Button 
                onClick={handleContactSubmit}
                disabled={isLoading || !contactValue.trim()}
                className="w-full h-12"
                data-testid="button-continue"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </>
                )}
              </Button>
            </div>
          )}

          {step === "otp" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-1">Enter verification code</h2>
                <p className="text-sm text-muted-foreground">
                  We sent a code to {loginMethod === "phone" ? phoneNumber : email}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="otp-input">Verification Code</Label>
                <Input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  placeholder="1234"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className="h-14 text-2xl text-center tracking-widest font-mono"
                  maxLength={4}
                  data-testid="input-otp"
                />
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Use <span className="font-mono font-bold">1234</span> for testing
                </p>
              </div>

              {error && (
                <p className="text-sm text-destructive" data-testid="text-error">{error}</p>
              )}

              <Button 
                onClick={handleOtpSubmit}
                disabled={isLoading || otp.length !== 4}
                className="w-full h-12"
                data-testid="button-verify-otp"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Check className="h-5 w-5 mr-2" />
                    Verify
                  </>
                )}
              </Button>
            </div>
          )}

          {step === "register-name" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-1">Create your account</h2>
                <p className="text-sm text-muted-foreground">What should we call you?</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name-input">Full Name</Label>
                <div className="relative">
                  <Input
                    id="name-input"
                    type="text"
                    placeholder="John Smith"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-12 text-lg pl-12"
                    data-testid="input-fullname"
                  />
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                </div>
              </div>

              {error && (
                <p className="text-sm text-destructive" data-testid="text-error">{error}</p>
              )}

              <Button 
                onClick={handleNameSubmit}
                disabled={!fullName.trim()}
                className="w-full h-12"
                data-testid="button-continue-name"
              >
                Continue
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </div>
          )}

          {step === "register-alt-contact" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-1">
                  Add your {loginMethod === "phone" ? "email" : "phone number"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  For account recovery and notifications
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="alt-contact-input">
                  {loginMethod === "phone" ? "Email Address" : "Phone Number"}
                </Label>
                <div className="relative">
                  {loginMethod === "phone" ? (
                    <Input
                      id="alt-contact-input"
                      type="email"
                      placeholder="you@example.com"
                      value={altContact}
                      onChange={(e) => setAltContact(e.target.value)}
                      className="h-12 text-lg pl-12"
                      data-testid="input-alt-contact"
                    />
                  ) : (
                    <Input
                      id="alt-contact-input"
                      type="tel"
                      placeholder="(555) 123-4567"
                      value={altContact}
                      onChange={(e) => setAltContact(e.target.value)}
                      className="h-12 text-lg pl-12"
                      data-testid="input-alt-contact"
                    />
                  )}
                  {loginMethod === "phone" ? (
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  ) : (
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </div>

              {error && (
                <p className="text-sm text-destructive" data-testid="text-error">{error}</p>
              )}

              <Button 
                onClick={handleAltContactSubmit}
                disabled={!altContact.trim()}
                className="w-full h-12"
                data-testid="button-continue-alt"
              >
                Continue
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </div>
          )}

          {step === "register-alt-otp" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-1">Verify your {loginMethod === "phone" ? "email" : "phone"}</h2>
                <p className="text-sm text-muted-foreground">
                  We sent a code to {altContact}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="alt-otp-input">Verification Code</Label>
                <Input
                  id="alt-otp-input"
                  type="text"
                  inputMode="numeric"
                  placeholder="1234"
                  value={altOtp}
                  onChange={(e) => setAltOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className="h-14 text-2xl text-center tracking-widest font-mono"
                  maxLength={4}
                  data-testid="input-alt-otp"
                />
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Use <span className="font-mono font-bold">1234</span> for testing
                </p>
              </div>

              {error && (
                <p className="text-sm text-destructive" data-testid="text-error">{error}</p>
              )}

              <Button 
                onClick={handleAltOtpSubmit}
                disabled={isLoading || altOtp.length !== 4}
                className="w-full h-12"
                data-testid="button-create-account"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Check className="h-5 w-5 mr-2" />
                    Create Account
                  </>
                )}
              </Button>
            </div>
          )}
        </Card>

        <p className="text-xs text-muted-foreground text-center mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
