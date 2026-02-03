import { useState } from "react";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Phone, Mail, ArrowRight, ArrowLeft, Check, Shield, User, Loader2, Home } from "lucide-react";

type LoginMethod = "phone" | "email";
type WizardStep = "contact" | "otp" | "register-name" | "register-alt-contact" | "register-alt-otp";

// Note: This is a UI template for login. 
// The developer should integrate a proper authentication provider (e.g., Replit Auth).
// Test OTP code for demo purposes: 1234
const TEST_OTP = "1234";

export default function Login() {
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

  const contactValue = loginMethod === "phone" ? phoneNumber : email;

  const handleContactSubmit = async () => {
    if (!contactValue.trim()) {
      setError(loginMethod === "phone" ? "Please enter your phone number" : "Please enter your email");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    // Demo: Simulate checking user - pretend user exists
    await new Promise(resolve => setTimeout(resolve, 500));
    setIsNewUser(false);
    setStep("otp");
    setIsLoading(false);
  };

  const handleOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    // Demo: Simulate OTP verification with test code
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (otp !== TEST_OTP) {
      setError("Invalid code. Use 1234 for demo.");
      setIsLoading(false);
      return;
    }
    
    // Demo successful - redirect to home
    setLocation("/");
  };

  const handleNewUserSubmit = async () => {
    if (step === "register-name") {
      if (!fullName.trim()) {
        setError("Please enter your full name");
        return;
      }
      setError("");
      setStep("register-alt-contact");
    } else if (step === "register-alt-contact") {
      if (!altContact.trim()) {
        setError(loginMethod === "phone" ? "Please enter your email" : "Please enter your phone number");
        return;
      }
      setError("");
      setStep("register-alt-otp");
    } else if (step === "register-alt-otp") {
      if (altOtp.length !== 4) {
        setError("Please enter the 4-digit code");
        return;
      }
      
      if (altOtp !== TEST_OTP) {
        setError("Invalid code. Use 1234 for demo.");
        return;
      }
      
      // Demo successful - redirect to home
      setLocation("/");
    }
  };

  const goBack = () => {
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

  const renderStep = () => {
    switch (step) {
      case "contact":
        return (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Welcome Back</h1>
              <p className="text-muted-foreground">Enter your phone or email to continue</p>
            </div>

            <div className="flex gap-2 p-1 bg-muted rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod("phone");
                  setError("");
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-colors ${
                  loginMethod === "phone"
                    ? "bg-background shadow-sm"
                    : "hover:bg-background/50"
                }`}
                data-testid="tab-phone"
              >
                <Phone className="h-4 w-4" />
                <span className="text-sm font-medium">Phone</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod("email");
                  setError("");
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-colors ${
                  loginMethod === "email"
                    ? "bg-background shadow-sm"
                    : "hover:bg-background/50"
                }`}
                data-testid="tab-email"
              >
                <Mail className="h-4 w-4" />
                <span className="text-sm font-medium">Email</span>
              </button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact">
                {loginMethod === "phone" ? "Phone Number" : "Email Address"}
              </Label>
              {loginMethod === "phone" ? (
                <Input
                  id="contact"
                  type="tel"
                  placeholder="555-123-4567"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  data-testid="input-phone"
                />
              ) : (
                <Input
                  id="contact"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="input-email"
                />
              )}
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button
              onClick={handleContactSubmit}
              disabled={isLoading}
              className="w-full"
              size="lg"
              data-testid="button-continue"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        );

      case "otp":
        return (
          <div className="space-y-6">
            <button
              type="button"
              onClick={goBack}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <div className="text-center space-y-2">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Verify Your {loginMethod === "phone" ? "Phone" : "Email"}</h1>
              <p className="text-muted-foreground">
                Enter the 4-digit code sent to<br />
                <span className="font-medium text-foreground">{contactValue}</span>
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="otp">Verification Code</Label>
              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                placeholder="1234"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="text-center text-2xl tracking-widest"
                data-testid="input-otp"
              />
              <p className="text-xs text-muted-foreground text-center">
                Demo code: 1234
              </p>
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button
              onClick={handleOtpSubmit}
              disabled={isLoading}
              className="w-full"
              size="lg"
              data-testid="button-verify"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Verify & Continue
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>

            <button
              type="button"
              onClick={() => setIsNewUser(true)}
              className="w-full text-sm text-muted-foreground hover:text-foreground"
              data-testid="button-new-user"
            >
              Don't have an account? <span className="text-primary font-medium">Sign up</span>
            </button>
          </div>
        );

      case "register-name":
        return (
          <div className="space-y-6">
            <button
              type="button"
              onClick={goBack}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <div className="text-center space-y-2">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Create Your Account</h1>
              <p className="text-muted-foreground">What should we call you?</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                data-testid="input-name"
              />
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button
              onClick={handleNewUserSubmit}
              className="w-full"
              size="lg"
              data-testid="button-next"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        );

      case "register-alt-contact":
        return (
          <div className="space-y-6">
            <button
              type="button"
              onClick={goBack}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <div className="text-center space-y-2">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                {loginMethod === "phone" ? (
                  <Mail className="h-8 w-8 text-primary" />
                ) : (
                  <Phone className="h-8 w-8 text-primary" />
                )}
              </div>
              <h1 className="text-2xl font-bold">
                Add Your {loginMethod === "phone" ? "Email" : "Phone"}
              </h1>
              <p className="text-muted-foreground">
                For account recovery and notifications
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="altContact">
                {loginMethod === "phone" ? "Email Address" : "Phone Number"}
              </Label>
              {loginMethod === "phone" ? (
                <Input
                  id="altContact"
                  type="email"
                  placeholder="you@example.com"
                  value={altContact}
                  onChange={(e) => setAltContact(e.target.value)}
                  data-testid="input-alt-contact"
                />
              ) : (
                <Input
                  id="altContact"
                  type="tel"
                  placeholder="555-123-4567"
                  value={altContact}
                  onChange={(e) => setAltContact(e.target.value)}
                  data-testid="input-alt-contact"
                />
              )}
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button
              onClick={handleNewUserSubmit}
              className="w-full"
              size="lg"
              data-testid="button-next"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        );

      case "register-alt-otp":
        return (
          <div className="space-y-6">
            <button
              type="button"
              onClick={goBack}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <div className="text-center space-y-2">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">
                Verify Your {loginMethod === "phone" ? "Email" : "Phone"}
              </h1>
              <p className="text-muted-foreground">
                Enter the 4-digit code sent to<br />
                <span className="font-medium text-foreground">{altContact}</span>
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="altOtp">Verification Code</Label>
              <Input
                id="altOtp"
                type="text"
                inputMode="numeric"
                placeholder="1234"
                maxLength={4}
                value={altOtp}
                onChange={(e) => setAltOtp(e.target.value.replace(/\D/g, ""))}
                className="text-center text-2xl tracking-widest"
                data-testid="input-alt-otp"
              />
              <p className="text-xs text-muted-foreground text-center">
                Demo code: 1234
              </p>
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button
              onClick={handleNewUserSubmit}
              disabled={isLoading}
              className="w-full"
              size="lg"
              data-testid="button-complete"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Complete Setup
                  <Check className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md p-6">
        {renderStep()}
      </Card>
      
      <button
        onClick={() => setLocation("/")}
        className="mt-4 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        data-testid="button-skip-login"
      >
        <Home className="h-4 w-4" />
        Skip to App (Demo Mode)
      </button>
      
      <p className="mt-4 text-xs text-muted-foreground text-center max-w-xs">
        This is a login UI template. Implement proper authentication before production use.
      </p>
    </div>
  );
}
