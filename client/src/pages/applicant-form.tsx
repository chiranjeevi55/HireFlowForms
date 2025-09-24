import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { FileUpload } from "@/components/ui/file-upload";
import { TagInput } from "@/components/ui/tag-input";
import { Users, User, Briefcase, GraduationCap, FolderOpen, ArrowLeft, ArrowRight, Save, Send } from "lucide-react";

const formSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  city: z.string().min(2, "City is required"),
  country: z.string().min(2, "Country is required"),
  experienceYears: z.string().min(1, "Experience level is required"),
  techStack: z.array(z.string()).min(1, "At least one technology is required"),
  degree: z.string().optional(),
  university: z.string().optional(),
  graduationYear: z.string().optional(),
  portfolioUrl: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  resume: z.any().optional(),
});

type FormData = z.infer<typeof formSchema>;

const steps = [
  { id: 1, title: "Personal", icon: User },
  { id: 2, title: "Experience", icon: Briefcase },
  { id: 3, title: "Education", icon: GraduationCap },
  { id: 4, title: "Portfolio", icon: FolderOpen },
];

const countries = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "UK", label: "United Kingdom" },
  { value: "AU", label: "Australia" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "IN", label: "India" },
];

const experienceLevels = [
  { value: "0-1", label: "0-1 years (Entry Level)" },
  { value: "2-3", label: "2-3 years" },
  { value: "4-5", label: "4-5 years" },
  { value: "6-8", label: "6-8 years (Senior)" },
  { value: "9-12", label: "9-12 years" },
  { value: "13+", label: "13+ years (Lead/Principal)" },
];

const degrees = [
  { value: "high-school", label: "High School Diploma" },
  { value: "associate", label: "Associate Degree" },
  { value: "bachelor", label: "Bachelor's Degree" },
  { value: "master", label: "Master's Degree" },
  { value: "phd", label: "Ph.D." },
  { value: "other", label: "Other" },
];

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 35 }, (_, i) => ({
  value: (currentYear - i).toString(),
  label: (currentYear - i).toString(),
}));

export default function ApplicantForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      city: "",
      country: "",
      experienceYears: "",
      techStack: [],
      degree: "",
      university: "",
      graduationYear: "",
      portfolioUrl: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const formData = new FormData();
      
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'techStack') {
          formData.append(key, JSON.stringify(value));
        } else if (key === 'resume' && value) {
          formData.append(key, value);
        } else if (value !== undefined && value !== "") {
          formData.append(key, value.toString());
        }
      });

      const response = await fetch("/api/applications", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to submit application");
      }

      return response.json();
    },
    onSuccess: () => {
      setShowSuccess(true);
      form.reset();
      setCurrentStep(1);
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    submitMutation.mutate(data);
  };

  const nextStep = async () => {
    const fieldsToValidate = getFieldsForStep(currentStep);
    const isValid = await form.trigger(fieldsToValidate);
    
    if (isValid) {
      if (currentStep < steps.length) {
        setCurrentStep(currentStep + 1);
      } else {
        form.handleSubmit(onSubmit)();
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const getFieldsForStep = (step: number): (keyof FormData)[] => {
    switch (step) {
      case 1:
        return ["fullName", "email", "phone", "city", "country"];
      case 2:
        return ["experienceYears", "techStack"];
      case 3:
        return [];
      case 4:
        return ["portfolioUrl"];
      default:
        return [];
    }
  };

  const progress = (currentStep / steps.length) * 100;

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Send className="text-green-600 h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Application Submitted!</h3>
            <p className="text-muted-foreground mb-6">
              Thank you for your interest! We'll review your application and get back to you within 3-5 business days.
            </p>
            <Button onClick={() => setShowSuccess(false)} data-testid="button-close-success">
              Got it
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Navigation */}
      <nav className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-primary text-primary-foreground w-10 h-10 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-semibold">TalentFlow</h1>
                <p className="text-xs text-muted-foreground">HR Recruiting Platform</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/login" className="text-muted-foreground hover:text-foreground">
                HR Login
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="py-8">
        <div className="max-w-2xl mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">Join Our Team</h2>
            <p className="text-muted-foreground">Fill out the form below to submit your application</p>
          </div>

          {/* Progress */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm font-medium">
                  Step {currentStep} of {steps.length}
                </span>
                <span className="text-sm text-muted-foreground">
                  {Math.round(progress)}% Complete
                </span>
              </div>
              <Progress value={progress} className="mb-3" />
              <div className="flex justify-between text-xs">
                {steps.map((step) => (
                  <span
                    key={step.id}
                    className={
                      step.id <= currentStep ? "text-primary font-medium" : "text-muted-foreground"
                    }
                  >
                    {step.title}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Form */}
          <Card>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              {currentStep === 1 && (
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-6 flex items-center">
                    <User className="text-primary mr-3 h-5 w-5" />
                    Personal Information
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        {...form.register("fullName")}
                        placeholder="Enter your full name"
                        data-testid="input-fullName"
                      />
                      {form.formState.errors.fullName && (
                        <p className="text-sm text-destructive mt-1">
                          {form.formState.errors.fullName.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="email">Email Address *</Label>
                        <Input
                          id="email"
                          type="email"
                          {...form.register("email")}
                          placeholder="john@example.com"
                          data-testid="input-email"
                        />
                        {form.formState.errors.email && (
                          <p className="text-sm text-destructive mt-1">
                            {form.formState.errors.email.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="phone">Phone Number *</Label>
                        <Input
                          id="phone"
                          type="tel"
                          {...form.register("phone")}
                          placeholder="+1 (555) 123-4567"
                          data-testid="input-phone"
                        />
                        {form.formState.errors.phone && (
                          <p className="text-sm text-destructive mt-1">
                            {form.formState.errors.phone.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">City *</Label>
                        <Input
                          id="city"
                          {...form.register("city")}
                          placeholder="San Francisco"
                          data-testid="input-city"
                        />
                        {form.formState.errors.city && (
                          <p className="text-sm text-destructive mt-1">
                            {form.formState.errors.city.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="country">Country *</Label>
                        <Select
                          value={form.watch("country")}
                          onValueChange={(value) => form.setValue("country", value)}
                        >
                          <SelectTrigger data-testid="select-country">
                            <SelectValue placeholder="Select Country" />
                          </SelectTrigger>
                          <SelectContent>
                            {countries.map((country) => (
                              <SelectItem key={country.value} value={country.value}>
                                {country.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {form.formState.errors.country && (
                          <p className="text-sm text-destructive mt-1">
                            {form.formState.errors.country.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}

              {currentStep === 2 && (
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-6 flex items-center">
                    <Briefcase className="text-primary mr-3 h-5 w-5" />
                    Professional Experience
                  </h3>
                  
                  <div className="space-y-6">
                    <div>
                      <Label htmlFor="experienceYears">Years of Professional Experience *</Label>
                      <Select
                        value={form.watch("experienceYears")}
                        onValueChange={(value) => form.setValue("experienceYears", value)}
                      >
                        <SelectTrigger data-testid="select-experience">
                          <SelectValue placeholder="Select experience level" />
                        </SelectTrigger>
                        <SelectContent>
                          {experienceLevels.map((level) => (
                            <SelectItem key={level.value} value={level.value}>
                              {level.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {form.formState.errors.experienceYears && (
                        <p className="text-sm text-destructive mt-1">
                          {form.formState.errors.experienceYears.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label>Technology Stack *</Label>
                      <p className="text-xs text-muted-foreground mb-3">
                        Type and press Enter to add technologies
                      </p>
                      <TagInput
                        value={form.watch("techStack")}
                        onChange={(tags) => form.setValue("techStack", tags)}
                        placeholder="Add technology..."
                        data-testid="input-techStack"
                      />
                      {form.formState.errors.techStack && (
                        <p className="text-sm text-destructive mt-1">
                          {form.formState.errors.techStack.message}
                        </p>
                      )}
                      <div className="mt-2 text-xs text-muted-foreground">
                        Popular: JavaScript, TypeScript, Node.js, Java, C#, AWS, Docker, Kubernetes
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}

              {currentStep === 3 && (
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-6 flex items-center">
                    <GraduationCap className="text-primary mr-3 h-5 w-5" />
                    Educational Background
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="degree">Highest Degree</Label>
                      <Select
                        value={form.watch("degree")}
                        onValueChange={(value) => form.setValue("degree", value)}
                      >
                        <SelectTrigger data-testid="select-degree">
                          <SelectValue placeholder="Select degree" />
                        </SelectTrigger>
                        <SelectContent>
                          {degrees.map((degree) => (
                            <SelectItem key={degree.value} value={degree.value}>
                              {degree.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="university">University/Institution</Label>
                      <Input
                        id="university"
                        {...form.register("university")}
                        placeholder="Stanford University"
                        data-testid="input-university"
                      />
                    </div>

                    <div>
                      <Label htmlFor="graduationYear">Graduation Year</Label>
                      <Select
                        value={form.watch("graduationYear")}
                        onValueChange={(value) => form.setValue("graduationYear", value)}
                      >
                        <SelectTrigger data-testid="select-graduationYear">
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          {years.map((year) => (
                            <SelectItem key={year.value} value={year.value}>
                              {year.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              )}

              {currentStep === 4 && (
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-6 flex items-center">
                    <FolderOpen className="text-primary mr-3 h-5 w-5" />
                    Portfolio & Resume
                  </h3>
                  
                  <div className="space-y-6">
                    <div>
                      <Label htmlFor="portfolioUrl">Portfolio/Website URL</Label>
                      <Input
                        id="portfolioUrl"
                        type="url"
                        {...form.register("portfolioUrl")}
                        placeholder="https://johndoe.dev"
                        data-testid="input-portfolioUrl"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Optional: Share your portfolio, GitHub, or personal website
                      </p>
                      {form.formState.errors.portfolioUrl && (
                        <p className="text-sm text-destructive mt-1">
                          {form.formState.errors.portfolioUrl.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label>Resume Upload *</Label>
                      <FileUpload
                        onFileSelect={(file) => form.setValue("resume", file)}
                        accept=".pdf,.doc,.docx"
                        maxSize={10 * 1024 * 1024} // 10MB
                        data-testid="input-resume"
                      />
                      <p className="text-xs text-muted-foreground mt-2">
                        PDF or DOC format, max 10MB
                      </p>
                    </div>
                  </div>
                </CardContent>
              )}

              {/* Navigation */}
              <div className="p-6 border-t border-border bg-muted/20">
                <div className="flex justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={prevStep}
                    disabled={currentStep === 1}
                    data-testid="button-prev"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Previous
                  </Button>

                  <div className="flex space-x-3">
                    <Button type="button" variant="outline" data-testid="button-save-draft">
                      <Save className="mr-2 h-4 w-4" />
                      Save Draft
                    </Button>
                    <Button
                      type="button"
                      onClick={nextStep}
                      disabled={submitMutation.isPending}
                      data-testid="button-next"
                    >
                      {submitMutation.isPending ? (
                        "Submitting..."
                      ) : currentStep === steps.length ? (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          Submit Application
                        </>
                      ) : (
                        <>
                          Next
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
