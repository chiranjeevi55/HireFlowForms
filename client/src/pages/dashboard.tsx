import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  UserCheck, 
  Clock, 
  UserX, 
  Search, 
  Download, 
  Eye, 
  CalendarPlus, 
  XCircle,
  RotateCcw,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Edit,
  Check,
  X
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { type Applicant } from "@shared/schema";

interface Filters {
  search: string;
  location: string;
  experience: string;
  techStack: string;
  status: string;
}

const experienceColors = {
  "0-1": "bg-yellow-100 text-yellow-800",
  "2-3": "bg-blue-100 text-blue-800", 
  "4-5": "bg-blue-100 text-blue-800",
  "6-8": "bg-green-100 text-green-800",
  "9-12": "bg-green-100 text-green-800",
  "13+": "bg-purple-100 text-purple-800",
};

const statusColors = {
  "new": "bg-blue-100 text-blue-800",
  "reviewing": "bg-yellow-100 text-yellow-800",
  "interview_scheduled": "bg-purple-100 text-purple-800",
  "interview_completed": "bg-orange-100 text-orange-800",
  "hired": "bg-green-100 text-green-800",
  "rejected": "bg-red-100 text-red-800",
};

const statusLabels = {
  "new": "New",
  "reviewing": "Reviewing",
  "interview_scheduled": "Interview Scheduled", 
  "interview_completed": "Interview Completed",
  "hired": "Hired",
  "rejected": "Rejected",
};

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
  { value: "0-1", label: "Entry Level (0-1 years)" },
  { value: "2-5", label: "Mid Level (2-5 years)" },
  { value: "6-8", label: "Senior (6-8 years)" },
  { value: "9+", label: "Lead/Principal (9+ years)" },
];

const techOptions = [
  "Python", "React", "JavaScript", "Java", "Node.js", "TypeScript", "AWS", "Docker"
];

const statusOptions = [
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "interview_scheduled", label: "Interview Scheduled" },
  { value: "interview_completed", label: "Interview Completed" },
  { value: "hired", label: "Hired" },
  { value: "rejected", label: "Rejected" },
];

export default function Dashboard() {
  const [filters, setFilters] = useState<Filters>({
    search: "",
    location: "",
    experience: "",
    techStack: "",
    status: "",
  });
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check authentication
  const { data: user, isError } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  // Redirect to login if not authenticated
  if (isError) {
    setLocation("/login");
    return null;
  }

  // Fetch applications
  const { data: applications = [], isLoading } = useQuery({
    queryKey: ["/api/applications", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      
      const response = await fetch(`/api/applications?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch applications");
      }
      return response.json();
    },
    enabled: !!user,
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/logout"),
    onSuccess: () => {
      queryClient.clear();
      setLocation("/login");
    },
  });

  const handleFilterChange = (key: keyof Filters, value: string) => {
    // Convert "all" back to empty string for the filter
    const filterValue = value === "all" ? "" : value;
    setFilters(prev => ({ ...prev, [key]: filterValue }));
  };

  const resetFilters = () => {
    setFilters({
      search: "",
      location: "",
      experience: "",
      techStack: "",
      status: "",
    });
  };

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: string; notes?: string }) => {
      const response = await apiRequest("PATCH", `/api/applications/${id}/status`, {
        status,
        notes
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/applications"] });
      toast({
        title: "Status Updated",
        description: "Applicant status has been updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const downloadResume = async (id: string, filename: string) => {
    try {
      const response = await fetch(`/api/applications/${id}/resume`);
      if (!response.ok) {
        throw new Error("Failed to download resume");
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename || "resume.pdf";
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download Complete",
        description: "Resume downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download resume",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "1 day ago";
    return `${diffDays} days ago`;
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  const stats = [
    { 
      icon: Users, 
      value: applications.length, 
      label: "Total Applications", 
      color: "bg-blue-50 text-blue-600" 
    },
    { 
      icon: UserCheck, 
      value: applications.filter((app: Applicant) => app.status === "reviewing").length, 
      label: "Under Review", 
      color: "bg-green-50 text-green-600" 
    },
    { 
      icon: Clock, 
      value: applications.filter((app: Applicant) => app.status === "interview_scheduled").length, 
      label: "Interview Scheduled", 
      color: "bg-yellow-50 text-yellow-600" 
    },
    { 
      icon: UserX, 
      value: applications.filter((app: Applicant) => {
        const date = new Date(app.createdAt || "");
        const now = new Date();
        const diffTime = now.getTime() - date.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 7;
      }).length, 
      label: "This Week", 
      color: "bg-purple-50 text-purple-600" 
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-xl font-semibold">HR Dashboard</h1>
              <p className="text-sm text-muted-foreground">Manage job applications</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-muted-foreground">
                Welcome, <span className="font-medium text-foreground">{(user as any)?.user?.username}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => logoutMutation.mutate()}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className={`p-3 rounded-lg ${stat.color}`}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <div className="ml-4">
                    <p className="text-2xl font-bold" data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
                      {stat.value}
                    </p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Filter Applications</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <Label htmlFor="search">Search</Label>
                <Input
                  id="search"
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Name, email, or skills..."
                  data-testid="input-search"
                />
              </div>

              <div>
                <Label htmlFor="location">Location</Label>
                <Select value={filters.location} onValueChange={(value) => handleFilterChange("location", value)}>
                  <SelectTrigger data-testid="select-location">
                    <SelectValue placeholder="All Locations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Locations</SelectItem>
                    {countries.map((country) => (
                      <SelectItem key={country.value} value={country.value}>
                        {country.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="experience">Experience Level</Label>
                <Select value={filters.experience} onValueChange={(value) => handleFilterChange("experience", value)}>
                  <SelectTrigger data-testid="select-experience">
                    <SelectValue placeholder="All Levels" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Levels</SelectItem>
                    {experienceLevels.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="techStack">Tech Stack</Label>
                <Select value={filters.techStack} onValueChange={(value) => handleFilterChange("techStack", value)}>
                  <SelectTrigger data-testid="select-techStack">
                    <SelectValue placeholder="All Technologies" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Technologies</SelectItem>
                    {techOptions.map((tech) => (
                      <SelectItem key={tech.toLowerCase()} value={tech.toLowerCase()}>
                        {tech}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={filters.status || "all"} onValueChange={(value) => handleFilterChange("status", value)}>
                  <SelectTrigger data-testid="select-status">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    {statusOptions.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-between items-center mt-4 pt-4 border-t border-border">
              <Button variant="outline" size="sm" onClick={resetFilters} data-testid="button-reset-filters">
                <RotateCcw className="h-4 w-4 mr-1" />
                Reset Filters
              </Button>
              <div className="text-sm text-muted-foreground">
                Showing {applications.length} applications
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Applications Table */}
        <Card>
          <CardContent className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold">Recent Applications</h3>
              <Button variant="outline" size="sm" data-testid="button-export">
                <Download className="h-4 w-4 mr-1" />
                Export CSV
              </Button>
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading applications...</div>
            ) : applications.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No applications found matching your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Applicant</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead>Tech Stack</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Applied</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {applications.map((application: Applicant) => {
                      const techStack = JSON.parse(application.techStack || "[]");
                      return (
                        <TableRow key={application.id} className="hover:bg-muted/30">
                          <TableCell>
                            <div className="flex items-center">
                              <div className="bg-primary text-primary-foreground w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium">
                                {getInitials(application.fullName)}
                              </div>
                              <div className="ml-3">
                                <p className="font-medium" data-testid={`text-name-${application.id}`}>
                                  {application.fullName}
                                </p>
                                <p className="text-sm text-muted-foreground" data-testid={`text-email-${application.id}`}>
                                  {application.email}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell data-testid={`text-location-${application.id}`}>
                            {application.city}, {application.country}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={experienceColors[application.experienceYears as keyof typeof experienceColors] || "bg-gray-100 text-gray-800"}
                              data-testid={`badge-experience-${application.id}`}
                            >
                              {application.experienceYears} years
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {techStack.slice(0, 3).map((tech: string, index: number) => (
                                <Badge key={index} variant="secondary" className="text-xs" data-testid={`badge-tech-${application.id}-${index}`}>
                                  {tech}
                                </Badge>
                              ))}
                              {techStack.length > 3 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{techStack.length - 3} more
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={statusColors[application.status as keyof typeof statusColors] || "bg-gray-100 text-gray-800"}
                              data-testid={`badge-status-${application.id}`}
                            >
                              {statusLabels[application.status as keyof typeof statusLabels] || application.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground" data-testid={`text-applied-${application.id}`}>
                            {formatDate(application.createdAt || "")}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Button variant="ghost" size="sm" data-testid={`button-view-${application.id}`}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              {application.resumeFilename && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => downloadResume(application.id, application.resumeFilename || "")}
                                  data-testid={`button-download-${application.id}`}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              )}
                              <StatusUpdateDialog 
                                applicant={application}
                                onStatusUpdate={(status, notes) => 
                                  updateStatusMutation.mutate({ id: application.id, status, notes })
                                }
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface StatusUpdateDialogProps {
  applicant: Applicant;
  onStatusUpdate: (status: string, notes?: string) => void;
}

function StatusUpdateDialog({ applicant, onStatusUpdate }: StatusUpdateDialogProps) {
  const [selectedStatus, setSelectedStatus] = useState(applicant.status);
  const [notes, setNotes] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = () => {
    onStatusUpdate(selectedStatus, notes);
    setIsOpen(false);
    setNotes("");
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "hired": return <Check className="h-4 w-4 text-green-600" />;
      case "rejected": return <X className="h-4 w-4 text-red-600" />;
      case "interview_scheduled": return <CalendarPlus className="h-4 w-4 text-purple-600" />;
      default: return <Edit className="h-4 w-4 text-blue-600" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" data-testid={`button-status-${applicant.id}`}>
          <Edit className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Application Status</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-2">Applicant: {applicant.fullName}</p>
            <p className="text-sm text-muted-foreground mb-4">Current Status: {statusLabels[applicant.status as keyof typeof statusLabels]}</p>
          </div>
          
          <div>
            <Label htmlFor="status">New Status</Label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(status.value)}
                      {status.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes about this status change..."
              className="min-h-[80px]"
            />
          </div>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={selectedStatus === applicant.status}
            >
              Update Status
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
