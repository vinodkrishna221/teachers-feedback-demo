import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogOut, Eye, TrendingUp, Star, BookOpen, Package, EyeOff, Users, Filter, Award } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { BundledFeedback, LegacyFeedbackData, FEEDBACK_QUESTIONS, Department, BatchYear, HODCreate } from "@/types/feedback";
import { apiService } from "@/services/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Pencil, Trash2, Plus, Building, GraduationCap, UserPlus, UserMinus } from "lucide-react";
import ReportViewer from "@/components/ReportViewer";

const PrincipalDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [feedbackData, setFeedbackData] = useState<LegacyFeedbackData[]>([]);
  const [bundledFeedback, setBundledFeedback] = useState<BundledFeedback[]>([]);
  const [filteredBundledFeedback, setFilteredBundledFeedback] = useState<BundledFeedback[]>([]);
  
  // Management state
  const [departments, setDepartments] = useState<Department[]>([]);
  const [batchYears, setBatchYears] = useState<BatchYear[]>([]);
  const [hods, setHODs] = useState<any[]>([]);
  // const [isLoading, setIsLoading] = useState(false); // Removed unused variable
  
  // New state for enhanced functionality
  const [studentsSummary, setStudentsSummary] = useState({ total_students: 0, completed_submissions: 0, participation_rate: 0 });
  const [availableSections, setAvailableSections] = useState<string[]>([]);
  
  // Enhanced analytics state
  const [departmentAnalytics, setDepartmentAnalytics] = useState({
    totalStudents: 0,
    participationRate: 0,
    averageRating: 0,
    excellenceRate: 0,
    facultyPerformance: [] as Array<{
      name: string;
      averageRating: number;
      totalRatings: number;
      subjects: string[];
    }>,
    subjectPerformance: [] as Array<{
      subject: string;
      averageRating: number;
      totalRatings: number;
    }>,
    sectionPerformance: [] as Array<{
      section: string;
      department: string;
      batchYear: string;
      completed: number;
      totalStudents: number;
      averageRating: number;
      participationRate: number;
      departmentAverage: number;
    }>,
    performanceTrends: [] as any[],
    insights: [] as any[]
  });
  
  // Filtered data state
  const [filteredBatchYears, setFilteredBatchYears] = useState<BatchYear[]>([]);
  const [filteredSections, setFilteredSections] = useState<string[]>([]);
  
  // Filter states for each tab
  const [overviewFilters, setOverviewFilters] = useState({
    department: 'all',
    batch_year: 'all',
    section: 'all'
  });
  
  const [studentFilters, setStudentFilters] = useState({
    department: 'all',
    batch_year: 'all',
    section: 'all',
    rating: 'all',
    date_from: '',
    date_to: ''
  });
  
  // Additional filter states for future implementation
  // const [subjectFilters, setSubjectFilters] = useState({...});
  // const [facultyFilters, setFacultyFilters] = useState({...});
  // const [trendsFilters, setTrendsFilters] = useState({...});
  // const [reportsFilters, setReportsFilters] = useState({...});
  
  // Form states
  const [newDepartment, setNewDepartment] = useState({ name: '', code: '', hod_id: '' });
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [newBatchYear, setNewBatchYear] = useState({ year_range: '', department: '', sections: ['A', 'B', 'C'] as ('A' | 'B' | 'C' | 'D')[] });
  const [editingBatchYear, setEditingBatchYear] = useState<BatchYear | null>(null);
  const [newHOD, setNewHOD] = useState<HODCreate>({ 
    username: '', 
    password: '', 
    name: '', 
    department: 'none',
    email: '',
    phone: ''
  });
  const [editingHOD, setEditingHOD] = useState<any | null>(null);
  const [newSections, setNewSections] = useState<string[]>([]);
  
  // Dialog states
  const [isDepartmentDialogOpen, setIsDepartmentDialogOpen] = useState(false);
  const [isEditDepartmentDialogOpen, setIsEditDepartmentDialogOpen] = useState(false);
  const [isBatchYearDialogOpen, setIsBatchYearDialogOpen] = useState(false);
  const [isEditBatchYearDialogOpen, setIsEditBatchYearDialogOpen] = useState(false);
  const [isHODDialogOpen, setIsHODDialogOpen] = useState(false);
  const [isEditHODDialogOpen, setIsEditHODDialogOpen] = useState(false);
  const [isSectionsDialogOpen, setIsSectionsDialogOpen] = useState(false);
  const [selectedBatchYear, setSelectedBatchYear] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    // Check if user is logged in and is principal
    if (!user || user.role !== 'principal') {
      navigate('/admin-login');
      return;
    }

    // Load data from API instead of localStorage
    loadManagementData();
    loadAnalyticsData();
  }, [user, navigate]);

  // Apply student filters
  useEffect(() => {
    let filtered = [...bundledFeedback];

    if (studentFilters.department && studentFilters.department !== 'all') {
      filtered = filtered.filter(bundle => bundle.department === studentFilters.department);
    }
    if (studentFilters.batch_year && studentFilters.batch_year !== 'all') {
      filtered = filtered.filter(bundle => bundle.batchYear === studentFilters.batch_year);
    }
    if (studentFilters.section && studentFilters.section !== 'all') {
      filtered = filtered.filter(bundle => bundle.studentSection === studentFilters.section);
    }
    if (studentFilters.rating && studentFilters.rating !== 'all') {
      filtered = filtered.filter(bundle => {
        const avgRating = (bundle.teacherFeedbacks || []).reduce((sum, tf) => sum + tf.overallRating, 0) / (bundle.teacherFeedbacks || []).length;
        switch (studentFilters.rating) {
          case 'excellent':
            return avgRating >= 8;
          case 'good':
            return avgRating >= 6 && avgRating < 8;
          case 'needs-improvement':
            return avgRating < 6;
          default:
            return true;
        }
      });
    }
    if (studentFilters.date_from) {
      filtered = filtered.filter(bundle => new Date(bundle.submittedAt) >= new Date(studentFilters.date_from));
    }
    if (studentFilters.date_to) {
      filtered = filtered.filter(bundle => new Date(bundle.submittedAt) <= new Date(studentFilters.date_to));
    }

    setFilteredBundledFeedback(filtered);
  }, [bundledFeedback, studentFilters]);

  const loadManagementData = async () => {
    try {
      
      // Load departments
      const departmentsResponse = await apiService.getDepartments();
      if (departmentsResponse.success && departmentsResponse.data?.departments) {
        const depts = Array.isArray(departmentsResponse.data.departments) 
          ? departmentsResponse.data.departments 
          : [];
        setDepartments(depts);
      } else {
        setDepartments([]);
      }
      
      // Load batch years
      const batchYearsResponse = await apiService.getBatchYears();
      if (batchYearsResponse.success && batchYearsResponse.data?.batch_years) {
        const batches = Array.isArray(batchYearsResponse.data.batch_years) 
          ? batchYearsResponse.data.batch_years 
          : [];
        setBatchYears(batches);
      } else {
        setBatchYears([]);
      }
      
      // Load HODs
      const hodsResponse = await apiService.getHODs();
      if (hodsResponse.success && hodsResponse.data?.hods) {
        const hodsList = Array.isArray(hodsResponse.data.hods) 
          ? hodsResponse.data.hods 
          : [];
        setHODs(hodsList);
      } else {
        setHODs([]);
      }
    } catch (error) {
      console.error('Error loading management data:', error);
      toast.error('Failed to load management data');
      // Reset to empty arrays on error
      setDepartments([]);
      setBatchYears([]);
      setHODs([]);
    }
  };

  const loadAnalyticsData = async () => {
    try {
      
      // Load feedback analytics
      const feedbackResponse = await apiService.getFeedbackAnalytics();
      if (feedbackResponse.success && feedbackResponse.data) {
        const feedback = Array.isArray(feedbackResponse.data) 
          ? feedbackResponse.data 
          : [];
        setFeedbackData(feedback);
      } else {
        setFeedbackData([]); // Ensure it's always an array
      }
      
      // Load bundled feedback
      const bundledResponse = await apiService.getFeedbackBundles();
      if (bundledResponse.success && bundledResponse.data?.bundles) {
        const bundles = Array.isArray(bundledResponse.data.bundles) 
          ? bundledResponse.data.bundles 
          : [];
        setBundledFeedback(bundles);
        setFilteredBundledFeedback(bundles);
      } else {
        setBundledFeedback([]); // Ensure it's always an array
        setFilteredBundledFeedback([]);
      }
      
      // Load students summary
      await loadStudentsSummary();
      
    } catch (error) {
      console.error('Error loading analytics data:', error);
      toast.error('Failed to load analytics data');
      // Reset to empty arrays on error
      setFeedbackData([]);
      setBundledFeedback([]);
      setFilteredBundledFeedback([]);
    }
  };

  const loadStudentsSummary = async (filters?: { department?: string; batch_year?: string; section?: string }) => {
    try {
      const response = await apiService.getStudentsSummary(filters);
      if (response.success && response.data) {
        setStudentsSummary(response.data);
      }
    } catch (error) {
      console.error('Error loading students summary:', error);
      // Don't show error toast for this as it's not critical
    }
  };

  // Initialize available sections
  useEffect(() => {
    setAvailableSections(['A', 'B', 'C', 'D']);
  }, []);

  // Load department analytics
  const loadDepartmentAnalytics = async (filters?: { department?: string; batch_year?: string; section?: string }) => {
    try {
      
      // Build filter params
      const filterParams: any = {};
      if (filters?.department && filters.department !== 'all') {
        filterParams.department = filters.department;
      }
      if (filters?.batch_year && filters.batch_year !== 'all') {
        filterParams.batch_year = filters.batch_year;
      }
      if (filters?.section && filters.section !== 'all') {
        filterParams.section = filters.section;
      }

      // Load students summary for the selected filters
      const summaryResponse = await apiService.getStudentsSummary(filterParams);
      if (summaryResponse.success && summaryResponse.data) {
        setStudentsSummary(summaryResponse.data);
      }

      // Load feedback bundles for analytics
      const bundlesResponse = await apiService.getFeedbackBundles(filterParams.department);
      if (bundlesResponse.success && bundlesResponse.data?.bundles) {
        const bundles = bundlesResponse.data.bundles;
        
        // Calculate analytics from bundles
        const totalStudents = summaryResponse.data?.total_students || 0;
        const completedSubmissions = bundles.length;
        const participationRate = totalStudents > 0 ? (completedSubmissions / totalStudents) * 100 : 0;
        
        // Calculate average rating
        const allRatings = bundles.flatMap((bundle: any) => 
          bundle.teacherFeedbacks.map((tf: any) => tf.overallRating)
        );
        const averageRating = allRatings.length > 0 
          ? allRatings.reduce((sum: number, rating: number) => sum + rating, 0) / allRatings.length 
          : 0;
        
        // Calculate excellence rate
        const excellentRatings = allRatings.filter((rating: number) => rating >= 8).length;
        const excellenceRate = allRatings.length > 0 ? (excellentRatings / allRatings.length) * 100 : 0;
        
        // Faculty performance analysis
        const facultyMap = new Map();
        bundles.forEach((bundle: any) => {
          bundle.teacherFeedbacks.forEach((tf: any) => {
            if (!facultyMap.has(tf.teacherName)) {
              facultyMap.set(tf.teacherName, { ratings: [], subjects: new Set() });
            }
            facultyMap.get(tf.teacherName).ratings.push(tf.overallRating);
            facultyMap.get(tf.teacherName).subjects.add(tf.subject);
          });
        });
        
        const facultyPerformance = Array.from(facultyMap.entries()).map(([name, data]: [string, any]) => ({
          name: String(name),
          averageRating: data.ratings.reduce((sum: number, rating: number) => sum + rating, 0) / data.ratings.length,
          totalRatings: Number(data.ratings.length),
          subjects: Array.from(data.subjects) as string[]
        })).sort((a, b) => b.averageRating - a.averageRating);
        
        // Subject performance analysis
        const subjectMap = new Map();
        bundles.forEach((bundle: any) => {
          bundle.teacherFeedbacks.forEach((tf: any) => {
            if (!subjectMap.has(tf.subject)) {
              subjectMap.set(tf.subject, []);
            }
            subjectMap.get(tf.subject).push(tf.overallRating);
          });
        });
        
        const subjectPerformance = Array.from(subjectMap.entries()).map(([subject, ratings]: [string, any]) => ({
          subject,
          averageRating: ratings.reduce((sum: number, rating: number) => sum + rating, 0) / ratings.length,
          totalRatings: ratings.length
        })).sort((a, b) => b.averageRating - a.averageRating);
        
        // Section performance analysis
        const sectionMap = new Map();
        bundles.forEach((bundle: any) => {
          const section = bundle.studentSection;
          const department = bundle.department || 'Unknown';
          const batchYear = bundle.batchYear || 'Unknown';
          const sectionKey = `${section}-${department}-${batchYear}`;
          
          if (!sectionMap.has(sectionKey)) {
            sectionMap.set(sectionKey, { 
              section, 
              department, 
              batchYear, 
              total: 0, 
              completed: 0, 
              ratings: [] 
            });
          }
          sectionMap.get(sectionKey).completed += 1;
          bundle.teacherFeedbacks.forEach((tf: any) => {
            sectionMap.get(sectionKey).ratings.push(tf.overallRating);
          });
        });
        
        // Calculate department average for comparison
        const departmentRatings = new Map();
        bundles.forEach((bundle: any) => {
          const department = bundle.department || 'Unknown';
          if (!departmentRatings.has(department)) {
            departmentRatings.set(department, []);
          }
          bundle.teacherFeedbacks.forEach((tf: any) => {
            departmentRatings.get(department).push(tf.overallRating);
          });
        });
        
        const departmentAverages = new Map();
        departmentRatings.forEach((ratings, department) => {
          const avg = ratings.length > 0 
            ? ratings.reduce((sum: number, rating: number) => sum + rating, 0) / ratings.length 
            : 0;
          departmentAverages.set(department, avg);
        });
        
        const sectionPerformance = Array.from(sectionMap.entries()).map(([, data]: [string, any]) => ({
          section: data.section,
          department: data.department,
          batchYear: data.batchYear,
          completed: data.completed,
          totalStudents: 0, // Will be fetched separately
          averageRating: data.ratings.length > 0 
            ? data.ratings.reduce((sum: number, rating: number) => sum + rating, 0) / data.ratings.length 
            : 0,
          participationRate: 0, // Will be calculated after fetching total students
          departmentAverage: departmentAverages.get(data.department) || 0
        }));
        
        // Fetch total students for each section to calculate accurate participation rates
        const sectionPerformanceWithStudents = await Promise.all(
          sectionPerformance.map(async (section) => {
            try {
              const studentCountResponse = await apiService.getStudentsSummary({
                department: section.department,
                batch_year: section.batchYear,
                section: section.section
              });
              
              const totalStudents = studentCountResponse.success && studentCountResponse.data 
                ? studentCountResponse.data.total_students 
                : 0;
              
              const participationRate = totalStudents > 0 
                ? (section.completed / totalStudents) * 100 
                : 0;
              
              return {
                ...section,
                totalStudents,
                participationRate: Math.round(participationRate * 100) / 100
              };
            } catch (error) {
              console.error(`Error fetching student count for section ${section.section}:`, error);
              return {
                ...section,
                totalStudents: 0,
                participationRate: 0
              };
            }
          })
        );
        
        setDepartmentAnalytics({
          totalStudents,
          participationRate,
          averageRating,
          excellenceRate,
          facultyPerformance,
          subjectPerformance,
          sectionPerformance: sectionPerformanceWithStudents,
          performanceTrends: [],
          insights: []
        });
      }
    } catch (error) {
      console.error('Error loading department analytics:', error);
    }
  };

  // Cascading filter logic
  useEffect(() => {
    // Filter batch years based on selected department
    if (overviewFilters.department !== 'all') {
      const filtered = batchYears.filter(batch => 
        batch.department === overviewFilters.department
      );
      setFilteredBatchYears(filtered);
      
      // Reset batch year if current selection is not available
      if (overviewFilters.batch_year !== 'all' && 
          !filtered.find(batch => batch.year_range === overviewFilters.batch_year)) {
        setOverviewFilters(prev => ({ ...prev, batch_year: 'all' }));
      }
    } else {
      setFilteredBatchYears(batchYears);
    }
  }, [overviewFilters.department, batchYears]);

  useEffect(() => {
    // Filter sections based on selected batch year
    if (overviewFilters.batch_year !== 'all') {
      // Find the batch year from all batch years, not just filtered ones
      const selectedBatch = batchYears.find(batch => 
        batch.year_range === overviewFilters.batch_year
      );
      if (selectedBatch && selectedBatch.sections) {
        setFilteredSections(selectedBatch.sections);
      } else {
        setFilteredSections(['A', 'B', 'C', 'D']);
      }
      
      // Reset section if current selection is not available
      if (overviewFilters.section !== 'all' && 
          selectedBatch?.sections && 
          !selectedBatch.sections.includes(overviewFilters.section as 'A' | 'B' | 'C' | 'D')) {
        setOverviewFilters(prev => ({ ...prev, section: 'all' }));
      }
    } else {
      setFilteredSections(['A', 'B', 'C', 'D']);
    }
  }, [overviewFilters.batch_year, batchYears]);

  // Load analytics when filters change
  useEffect(() => {
    loadDepartmentAnalytics(overviewFilters);
  }, [overviewFilters]);

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.info('Logged out successfully');
  };

  // Department management handlers
  const handleCreateDepartment = async () => {
    if (!newDepartment.name || !newDepartment.code) {
      toast.error('Please fill all required fields');
      return;
    }
    
    try {
      const departmentData = {
        name: newDepartment.name,
        code: newDepartment.code,
        ...(newDepartment.hod_id && newDepartment.hod_id !== 'none' && { hod_id: newDepartment.hod_id })
      };
      
      const response = await apiService.createDepartment(departmentData);
      if (response.success) {
        toast.success('Department created successfully');
        setNewDepartment({ name: '', code: '', hod_id: '' });
        setIsDepartmentDialogOpen(false);
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to create department');
      }
    } catch (error) {
      console.error('Error creating department:', error);
      toast.error('Failed to create department');
    }
  };

  const handleEditDepartment = (department: Department) => {
    setEditingDepartment(department);
    setIsEditDepartmentDialogOpen(true);
  };

  const handleUpdateDepartment = async () => {
    if (!editingDepartment || !editingDepartment.name || !editingDepartment.code) {
      toast.error('Please fill all required fields');
      return;
    }
    
    try {
      const departmentData = {
        name: editingDepartment.name,
        code: editingDepartment.code,
        ...(editingDepartment.description && { description: editingDepartment.description }),
        ...(editingDepartment.hod_id && editingDepartment.hod_id !== 'none' && { hod_id: editingDepartment.hod_id })
      };
      
      const response = await apiService.updateDepartment(editingDepartment.id, departmentData);
      if (response.success) {
        toast.success('Department updated successfully');
        setEditingDepartment(null);
        setIsEditDepartmentDialogOpen(false);
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to update department');
      }
    } catch (error) {
      console.error('Error updating department:', error);
      toast.error('Failed to update department');
    }
  };

  const handleDeleteDepartment = async (department: Department) => {
    if (!confirm(`Are you sure you want to delete ${department.name}? This action cannot be undone.`)) {
      return;
    }
    
    try {
      const response = await apiService.deleteDepartment(department.id);
      if (response.success) {
        toast.success('Department deleted successfully');
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to delete department');
      }
    } catch (error) {
      console.error('Error deleting department:', error);
      toast.error('Failed to delete department');
    }
  };

  // Batch year management handlers
  const handleCreateBatchYear = async () => {
    if (!newBatchYear.year_range || !newBatchYear.department) {
      toast.error('Please fill all required fields');
      return;
    }
    
    // Validate batch year format
    if (!/^\d{4}-\d{4}$/.test(newBatchYear.year_range)) {
      toast.error('Batch year must be in format YYYY-YYYY (e.g., 2024-2028)');
      return;
    }
    
    try {
      // Use the selected sections from the form
      const batchDataWithSections = {
        year_range: newBatchYear.year_range,
        department: newBatchYear.department,
        sections: newBatchYear.sections
      };
      
      const response = await apiService.createBatchYear(batchDataWithSections);
      if (response.success) {
        toast.success(`Batch year created successfully with sections ${newBatchYear.sections.join(', ')}`);
        setNewBatchYear({ year_range: '', department: '', sections: ['A', 'B', 'C'] });
        setIsBatchYearDialogOpen(false);
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to create batch year');
      }
    } catch (error) {
      console.error('Error creating batch year:', error);
      toast.error('Failed to create batch year');
    }
  };

  // HOD management handlers
  const handleCreateHOD = async () => {
    if (!newHOD.username || !newHOD.password || !newHOD.name) {
      toast.error('Please fill all required fields');
      return;
    }
    
    try {
      const hodData = {
        username: newHOD.username,
        password: newHOD.password,
        name: newHOD.name,
        ...(newHOD.email && { email: newHOD.email }),
        ...(newHOD.phone && { phone: newHOD.phone }),
        ...(newHOD.department && newHOD.department !== "none" && { department: newHOD.department })
      };
      
      const response = await apiService.createHOD(hodData);
      if (response.success) {
        toast.success('HOD created successfully');
        setNewHOD({ 
          username: '', 
          password: '', 
          name: '', 
          department: 'none',
          email: '', 
          phone: '' 
        });
        setIsHODDialogOpen(false);
        setShowPassword(false);
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to create HOD');
      }
    } catch (error) {
      console.error('Error creating HOD:', error);
      toast.error('Failed to create HOD');
    }
  };

  const handleEditHOD = (hod: any) => {
    setEditingHOD(hod);
    setIsEditHODDialogOpen(true);
  };

  const handleUpdateHOD = async () => {
    if (!editingHOD || !editingHOD.username || !editingHOD.name || !editingHOD.department) {
      toast.error('Please fill all required fields');
      return;
    }
    
    try {
      const response = await apiService.updateHOD(editingHOD.id, {
        username: editingHOD.username,
        password: editingHOD.password || undefined,
        name: editingHOD.name,
        email: editingHOD.email,
        phone: editingHOD.phone,
        department: editingHOD.department
      });
      if (response.success) {
        toast.success('HOD updated successfully');
        setEditingHOD(null);
        setIsEditHODDialogOpen(false);
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to update HOD');
      }
    } catch (error) {
      console.error('Error updating HOD:', error);
      toast.error('Failed to update HOD');
    }
  };

  // HOD-Department Assignment handlers
  const handleAssignHODToDepartment = async (hodId: string, departmentCode: string) => {
    try {
      const response = await apiService.assignHODToDepartment(hodId, departmentCode);
      if (response.success) {
        toast.success('HOD assigned to department successfully');
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to assign HOD to department');
      }
    } catch (error) {
      console.error('Error assigning HOD to department:', error);
      toast.error('Failed to assign HOD to department');
    }
  };

  const handleUnassignHODFromDepartment = async (hodId: string) => {
    try {
      const response = await apiService.unassignHODFromDepartment(hodId);
      if (response.success) {
        toast.success('HOD unassigned from department successfully');
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to unassign HOD from department');
      }
    } catch (error) {
      console.error('Error unassigning HOD from department:', error);
      toast.error('Failed to unassign HOD from department');
    }
  };

  const handleAssignDepartmentToHOD = async (departmentId: string, hodId: string) => {
    try {
      const response = await apiService.assignDepartmentToHOD(departmentId, hodId);
      if (response.success) {
        toast.success('HOD assigned to department successfully');
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to assign HOD to department');
      }
    } catch (error) {
      console.error('Error assigning HOD to department:', error);
      toast.error('Failed to assign HOD to department');
    }
  };

  const handleDeactivateHOD = async (hod: any) => {
    if (!confirm(`Are you sure you want to deactivate ${hod.name}? This will remove their access to the system.`)) {
      return;
    }
    
    try {
      const response = await apiService.deleteHOD(hod.id);
      if (response.success) {
        toast.success('HOD deactivated successfully');
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to deactivate HOD');
      }
    } catch (error) {
      console.error('Error deactivating HOD:', error);
      toast.error('Failed to deactivate HOD');
    }
  };

  // Section management handlers
  const handleAddSections = async () => {
    if (!selectedBatchYear || newSections.length === 0) {
      toast.error('Please select batch year and add sections');
      return;
    }
    
    try {
      // Use the new simple sections endpoint
      const response = await apiService.addSectionsSimple(selectedBatchYear, newSections);
      if (response.success) {
        toast.success('Sections added successfully');
        setNewSections([]);
        setSelectedBatchYear('');
        setIsSectionsDialogOpen(false);
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to add sections');
      }
    } catch (error) {
      console.error('Error adding sections:', error);
      toast.error('Failed to add sections');
    }
  };

  // Alternative simple sections handler
  const handleAddSectionsSimple = async () => {
    if (!selectedBatchYear) {
      toast.error('Please select batch year');
      return;
    }
    
    const sectionsInput = prompt('Enter sections separated by commas (e.g., A,B,C):');
    if (!sectionsInput || sectionsInput.trim() === '') {
      return;
    }
    
    try {
      const response = await apiService.addSectionsSimple(selectedBatchYear, sectionsInput.trim());
      if (response.success) {
        toast.success('Sections added successfully');
        setSelectedBatchYear('');
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to add sections');
      }
    } catch (error) {
      console.error('Error adding sections:', error);
      toast.error('Failed to add sections');
    }
  };

  const addSection = () => {
    const section = prompt('Enter section letter (A, B, C, D):');
    if (section && ['A', 'B', 'C', 'D'].includes(section.toUpperCase())) {
      const upperSection = section.toUpperCase();
      if (!newSections.includes(upperSection)) {
        setNewSections([...newSections, upperSection]);
      } else {
        toast.error('Section already added');
      }
    }
  };

  const removeSection = (section: string) => {
    setNewSections((Array.isArray(newSections) ? newSections : []).filter(s => s !== section));
  };

  const handleEditBatchYear = (batchYear: BatchYear) => {
    setEditingBatchYear(batchYear);
    setIsEditBatchYearDialogOpen(true);
  };

  const handleUpdateBatchYear = async () => {
    if (!editingBatchYear || !editingBatchYear.year_range || !editingBatchYear.department) {
      toast.error('Please fill all required fields');
      return;
    }
    
    // Validate batch year format
    if (!/^\d{4}-\d{4}$/.test(editingBatchYear.year_range)) {
      toast.error('Batch year must be in format YYYY-YYYY (e.g., 2024-2028)');
      return;
    }
    
    try {
      const response = await apiService.updateBatchYear(editingBatchYear.id, {
        year_range: editingBatchYear.year_range,
        department: editingBatchYear.department,
        sections: editingBatchYear.sections
      });
      if (response.success) {
        toast.success('Batch year updated successfully');
        setEditingBatchYear(null);
        setIsEditBatchYearDialogOpen(false);
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to update batch year');
      }
    } catch (error) {
      console.error('Error updating batch year:', error);
      toast.error('Failed to update batch year');
    }
  };

  const handleDeleteBatchYear = async (batchYear: BatchYear) => {
    if (!confirm(`Are you sure you want to delete batch year ${batchYear.year_range}? This action cannot be undone.`)) {
      return;
    }
    
    try {
      const response = await apiService.deleteBatchYear(batchYear.id);
      if (response.success) {
        toast.success('Batch year deleted successfully');
        loadManagementData();
      } else {
        toast.error(response.message || 'Failed to delete batch year');
      }
    } catch (error) {
      console.error('Error deleting batch year:', error);
      toast.error('Failed to delete batch year');
    }
  };

  // Calculate comprehensive statistics combining both data sources
  const allFeedbackItems = [
    ...(Array.isArray(feedbackData) ? feedbackData : []),
    ...(Array.isArray(bundledFeedback) ? bundledFeedback : []).flatMap(bundle => {
      if (!bundle || !Array.isArray(bundle.teacherFeedbacks)) {
        return [];
      }
      return bundle.teacherFeedbacks.map(tf => ({
        id: bundle.id || '',
        subject: tf.subject || '',
        faculty: tf.teacherName || '',
        rating: tf.overallRating || 0,
        feedback: tf.detailedFeedback || '',
        suggestions: tf.suggestions || '',
        submittedAt: bundle.submittedAt || new Date().toISOString(),
        studentSection: bundle.studentSection || ''
      }));
    })
  ];

  const totalFeedback = Array.isArray(allFeedbackItems) ? allFeedbackItems.length : 0;
  const averageRating = totalFeedback > 0 
    ? (Array.isArray(allFeedbackItems) 
        ? allFeedbackItems.reduce((sum, item) => sum + (item?.rating || 0), 0) / totalFeedback 
        : 0).toFixed(1)
    : '0';
  
  const sectionA = Array.isArray(allFeedbackItems) 
    ? allFeedbackItems.filter(item => item && item.studentSection === 'A').length 
    : 0;
  const sectionB = Array.isArray(allFeedbackItems) 
    ? allFeedbackItems.filter(item => item && item.studentSection === 'B').length 
    : 0;

  // Subject performance analysis
  const subjectPerformance: Record<string, { total: number; count: number; ratings: number[] }> = {};
  if (Array.isArray(allFeedbackItems)) {
    allFeedbackItems.forEach(item => {
      if (item && item.subject) {
        const subject = item.subject;
        if (!subjectPerformance[subject]) {
          subjectPerformance[subject] = { total: 0, count: 0, ratings: [] };
        }
        const subjectData = subjectPerformance[subject];
        subjectData.total += item.rating || 0;
        subjectData.count += 1;
        subjectData.ratings.push(item.rating || 0);
      }
    });
  }

  // Faculty performance analysis
  const facultyPerformance: Record<string, { total: number; count: number; ratings: number[]; subjects: Set<string> }> = {};
  if (Array.isArray(allFeedbackItems)) {
    allFeedbackItems.forEach(item => {
      if (item && item.faculty) {
        const faculty = item.faculty;
        if (!facultyPerformance[faculty]) {
          facultyPerformance[faculty] = { total: 0, count: 0, ratings: [], subjects: new Set() };
        }
        const facultyData = facultyPerformance[faculty];
        facultyData.total += item.rating || 0;
        facultyData.count += 1;
        facultyData.ratings.push(item.rating || 0);
        if (item.subject) {
          facultyData.subjects.add(item.subject);
        }
      }
    });
  }

  // Department performance metrics
  const excellentRatings = Array.isArray(allFeedbackItems) 
    ? allFeedbackItems.filter(item => item && (item.rating || 0) >= 8).length 
    : 0;
  // Removed unused variables: averageRatings, poorRatings

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="w-full max-w-none px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Principal Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Welcome, Dr. Sudhakar | Principal
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="text-muted-foreground"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-none px-4 py-8">
        {/* Executive Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card className="card-academic">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Responses</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{totalFeedback}</div>
              <p className="text-xs text-muted-foreground">Individual feedback items</p>
            </CardContent>
          </Card>

          <Card className="card-academic">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Students</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {studentsSummary.completed_submissions}/{studentsSummary.total_students}
              </div>
              <p className="text-xs text-muted-foreground">Students completed/total students</p>
            </CardContent>
          </Card>

          <Card className="card-academic">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dept. Rating</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">{averageRating}/10</div>
              <p className="text-xs text-muted-foreground">Overall department average</p>
            </CardContent>
          </Card>

          <Card className="card-academic">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Excellence Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">
                {totalFeedback > 0 ? Math.round((excellentRatings / totalFeedback) * 100) : 0}%
              </div>
              <p className="text-xs text-muted-foreground">Ratings 8+ out of 10</p>
            </CardContent>
          </Card>

          <Card className="card-academic">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Subjects Covered</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {Object.keys(subjectPerformance).length}
              </div>
              <p className="text-xs text-muted-foreground">Different subjects reviewed</p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analytics */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-9">
            <TabsTrigger value="overview">Department Overview</TabsTrigger>
            <TabsTrigger value="students">Student Submissions</TabsTrigger>
            <TabsTrigger value="subjects">Subject Performance</TabsTrigger>
            <TabsTrigger value="faculty">Faculty Analysis</TabsTrigger>
            <TabsTrigger value="trends">Performance Trends</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="hods">HOD Management</TabsTrigger>
            <TabsTrigger value="departments">Departments</TabsTrigger>
            <TabsTrigger value="batches">Batch Years</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            {/* Enhanced Filter Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Department Overview Filters
                </CardTitle>
                <CardDescription>Filter data by department, batch year, and section with cascading selection</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="overview-department">Department</Label>
                    <Select 
                      value={overviewFilters.department} 
                      onValueChange={(value) => {
                        setOverviewFilters(prev => ({ 
                          ...prev, 
                          department: value,
                          batch_year: 'all', // Reset batch year when department changes
                          section: 'all'     // Reset section when department changes
                        }));
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Departments" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.code}>
                            {dept.name} ({dept.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="overview-batch">Batch Year</Label>
                    <Select 
                      value={overviewFilters.batch_year} 
                      onValueChange={(value) => {
                        setOverviewFilters(prev => ({ 
                          ...prev, 
                          batch_year: value,
                          section: 'all' // Reset section when batch year changes
                        }));
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Batch Years" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Batch Years</SelectItem>
                        {filteredBatchYears.map((batch) => (
                          <SelectItem key={batch.id} value={batch.year_range}>
                            {batch.year_range}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="overview-section">Section</Label>
                    <Select 
                      value={overviewFilters.section} 
                      onValueChange={(value) => setOverviewFilters(prev => ({ ...prev, section: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Sections" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sections</SelectItem>
                        {filteredSections.map((section) => (
                          <SelectItem key={section} value={section}>Section {section}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button 
                      variant="outline" 
                      onClick={() => setOverviewFilters({ department: 'all', batch_year: 'all', section: 'all' })}
                      className="w-full"
                    >
                      Clear Filters
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Executive Summary Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Students</p>
                      <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                        {departmentAnalytics.totalStudents}
                      </p>
                    </div>
                    <div className="p-2 bg-blue-500/10 rounded-full">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                  <p className="text-xs text-blue-600/70 mt-1">Active students</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-600 dark:text-green-400">Participation Rate</p>
                      <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                        {departmentAnalytics.participationRate.toFixed(1)}%
                      </p>
                    </div>
                    <div className="p-2 bg-green-500/10 rounded-full">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                    </div>
                  </div>
                  <p className="text-xs text-green-600/70 mt-1">Feedback completion</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Average Rating</p>
                      <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                        {departmentAnalytics.averageRating.toFixed(1)}/10
                      </p>
                    </div>
                    <div className="p-2 bg-purple-500/10 rounded-full">
                      <Star className="h-5 w-5 text-purple-600" />
                    </div>
                  </div>
                  <p className="text-xs text-purple-600/70 mt-1">Overall performance</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-orange-600 dark:text-orange-400">Excellence Rate</p>
                      <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">
                        {departmentAnalytics.excellenceRate.toFixed(1)}%
                      </p>
                    </div>
                    <div className="p-2 bg-orange-500/10 rounded-full">
                      <Star className="h-5 w-5 text-orange-600" />
                    </div>
                  </div>
                  <p className="text-xs text-orange-600/70 mt-1">Ratings 8+ out of 10</p>
                </CardContent>
              </Card>
            </div>

            {/* Enhanced Analytics Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Enhanced Performance Distribution */}
              <Card className="card-academic">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Performance Distribution
                  </CardTitle>
                  <CardDescription>Rating categories breakdown with percentages</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(() => {
                    const totalRatings = departmentAnalytics.facultyPerformance.reduce((sum, faculty) => sum + faculty.totalRatings, 0);
                    const excellentCount = departmentAnalytics.facultyPerformance
                      .filter(faculty => faculty.averageRating >= 8)
                      .reduce((sum, faculty) => sum + faculty.totalRatings, 0);
                    const goodCount = departmentAnalytics.facultyPerformance
                      .filter(faculty => faculty.averageRating >= 6 && faculty.averageRating < 8)
                      .reduce((sum, faculty) => sum + faculty.totalRatings, 0);
                    const needsImprovementCount = departmentAnalytics.facultyPerformance
                      .filter(faculty => faculty.averageRating < 6)
                      .reduce((sum, faculty) => sum + faculty.totalRatings, 0);

                    return (
                      <>
                  <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            <span className="text-success font-medium">Excellent (8-10)</span>
                          </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-32 bg-muted rounded-full h-3">
                        <div 
                                className="bg-green-500 h-3 rounded-full transition-all duration-300" 
                                style={{ width: `${totalRatings > 0 ? (excellentCount / totalRatings) * 100 : 0}%` }}
                        />
                      </div>
                            <span className="text-sm font-medium w-12">{excellentCount}</span>
                            <span className="text-xs text-muted-foreground">
                              ({totalRatings > 0 ? ((excellentCount / totalRatings) * 100).toFixed(1) : 0}%)
                            </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                            <span className="text-warning font-medium">Good (6-7)</span>
                          </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-32 bg-muted rounded-full h-3">
                        <div 
                                className="bg-yellow-500 h-3 rounded-full transition-all duration-300" 
                                style={{ width: `${totalRatings > 0 ? (goodCount / totalRatings) * 100 : 0}%` }}
                        />
                      </div>
                            <span className="text-sm font-medium w-12">{goodCount}</span>
                            <span className="text-xs text-muted-foreground">
                              ({totalRatings > 0 ? ((goodCount / totalRatings) * 100).toFixed(1) : 0}%)
                            </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                            <span className="text-destructive font-medium">Needs Improvement (1-5)</span>
                          </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-32 bg-muted rounded-full h-3">
                        <div 
                                className="bg-red-500 h-3 rounded-full transition-all duration-300" 
                                style={{ width: `${totalRatings > 0 ? (needsImprovementCount / totalRatings) * 100 : 0}%` }}
                        />
                      </div>
                            <span className="text-sm font-medium w-12">{needsImprovementCount}</span>
                            <span className="text-xs text-muted-foreground">
                              ({totalRatings > 0 ? ((needsImprovementCount / totalRatings) * 100).toFixed(1) : 0}%)
                            </span>
                    </div>
                  </div>
                      </>
                    );
                  })()}
                </CardContent>
              </Card>

              {/* Enhanced Section Performance */}
              <Card className="card-academic">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Section Performance Matrix
                  </CardTitle>
                  <CardDescription>Student response rates and performance by section</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {departmentAnalytics.sectionPerformance.length > 0 ? (
                    departmentAnalytics.sectionPerformance.map((section, index) => {
                      const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500'];
                      const color = colors[index % colors.length];
                      const participationRate = section.participationRate || 0;
                      const isAboveAverage = section.averageRating > section.departmentAverage;
                      const isBelowAverage = section.averageRating < section.departmentAverage;
                      
                      return (
                        <div key={`${section.section}-${section.department}-${section.batchYear}`} className="space-y-3 p-4 border rounded-lg bg-card">
                          {/* Header with section info and rating */}
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <div className={`w-3 h-3 ${color} rounded-full`}></div>
                                <span className="font-semibold text-lg">Section {section.section}</span>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Badge variant="outline" className="text-xs">
                                  {section.department}
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  {section.batchYear}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={section.averageRating >= 8 ? "default" : section.averageRating >= 6 ? "secondary" : "destructive"}>
                                {section.averageRating.toFixed(1)}/10
                              </Badge>
                              {section.departmentAverage > 0 && (
                                <div className="flex items-center gap-1 text-xs">
                                  {isAboveAverage ? (
                                    <span className="text-green-600 flex items-center gap-1">
                                      <span>↗</span> Above dept avg
                                    </span>
                                  ) : isBelowAverage ? (
                                    <span className="text-red-600 flex items-center gap-1">
                                      <span>↘</span> Below dept avg
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">≈ Dept avg</span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* Participation metrics */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Participation</span>
                              <span className="font-medium">
                                {section.completed}/{section.totalStudents} students
                              </span>
                            </div>
                            <div className="flex items-center space-x-3">
                              <div className="flex-1 bg-muted rounded-full h-3">
                                <div 
                                  className={`${color} h-3 rounded-full transition-all duration-300`}
                                  style={{ width: `${Math.min(participationRate, 100)}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium min-w-[3rem]">
                                {participationRate.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                          <Users className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="font-medium">No section data available</h3>
                          <p className="text-sm text-muted-foreground">
                            Please select a department and/or batch year to view section performance
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Faculty Performance Overview */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Faculty Performance Overview
                </CardTitle>
                <CardDescription>Top performers and areas needing attention</CardDescription>
              </CardHeader>
              <CardContent>
                {departmentAnalytics.facultyPerformance.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {departmentAnalytics.facultyPerformance.slice(0, 6).map((faculty) => (
                      <div key={faculty.name} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium truncate">{faculty.name}</h4>
                          <Badge variant={faculty.averageRating >= 8 ? "default" : "secondary"}>
                            {faculty.averageRating.toFixed(1)}/10
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground mb-2">
                          {faculty.totalRatings} ratings • {faculty.subjects.length} subject{faculty.subjects.length > 1 ? 's' : ''}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {faculty.subjects.slice(0, 2).map((subject, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {subject}
                            </Badge>
                          ))}
                          {faculty.subjects.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{faculty.subjects.length - 2} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No faculty performance data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Subject Performance Breakdown */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Subject Performance Breakdown
                </CardTitle>
                <CardDescription>Average ratings and response counts by subject</CardDescription>
              </CardHeader>
              <CardContent>
                {departmentAnalytics.subjectPerformance.length > 0 ? (
                  <div className="space-y-4">
                    {departmentAnalytics.subjectPerformance.map((subject) => (
                      <div key={subject.subject} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1">
                          <h4 className="font-medium">{subject.subject}</h4>
                          <p className="text-sm text-muted-foreground">{subject.totalRatings} responses</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="text-2xl font-bold">{subject.averageRating.toFixed(1)}/10</div>
                            <div className="text-xs text-muted-foreground">Average Rating</div>
                          </div>
                          <div className="w-16 h-16 relative">
                            <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                              <path
                                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                fill="none"
                                stroke="#e5e7eb"
                                strokeWidth="2"
                              />
                              <path
                                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                fill="none"
                                stroke={subject.averageRating >= 8 ? "#10b981" : subject.averageRating >= 6 ? "#f59e0b" : "#ef4444"}
                                strokeWidth="2"
                                strokeDasharray={`${(subject.averageRating / 10) * 100}, 100`}
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center text-xs font-medium">
                              {Math.round((subject.averageRating / 10) * 100)}%
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No subject performance data available
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="students">
            {/* Filter Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Student Submissions Filters</CardTitle>
                <CardDescription>Filter student submissions by department, batch year, section, and rating</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div>
                    <Label htmlFor="student-department">Department</Label>
                    <Select value={studentFilters.department} onValueChange={(value) => setStudentFilters(prev => ({ ...prev, department: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Departments" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.code}>
                            {dept.name} ({dept.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="student-batch">Batch Year</Label>
                    <Select value={studentFilters.batch_year} onValueChange={(value) => setStudentFilters(prev => ({ ...prev, batch_year: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Batch Years" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Batch Years</SelectItem>
                        {batchYears.map((batch) => (
                          <SelectItem key={batch.id} value={batch.year_range}>
                            {batch.year_range}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="student-section">Section</Label>
                    <Select value={studentFilters.section} onValueChange={(value) => setStudentFilters(prev => ({ ...prev, section: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Sections" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sections</SelectItem>
                        {availableSections.map((section) => (
                          <SelectItem key={section} value={section}>Section {section}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="student-rating">Rating</Label>
                    <Select value={studentFilters.rating} onValueChange={(value) => setStudentFilters(prev => ({ ...prev, rating: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Ratings" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Ratings</SelectItem>
                        <SelectItem value="excellent">Excellent (≥8)</SelectItem>
                        <SelectItem value="good">Good (6-7)</SelectItem>
                        <SelectItem value="needs-improvement">Needs Improvement (&lt;6)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="student-date-from">Date From</Label>
                    <Input
                      id="student-date-from"
                      type="date"
                      value={studentFilters.date_from}
                      onChange={(e) => setStudentFilters(prev => ({ ...prev, date_from: e.target.value }))}
                    />
                  </div>
                  <div className="flex items-end">
                    <Button 
                      variant="outline" 
                      onClick={() => setStudentFilters({ department: 'all', batch_year: 'all', section: 'all', rating: 'all', date_from: '', date_to: '' })}
                      className="w-full"
                    >
                      Clear Filters
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-academic">
              <CardHeader>
                <CardTitle>Student Feedback Submissions</CardTitle>
                <CardDescription>Comprehensive 10-question feedback from students</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredBundledFeedback.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No student submissions found</p>
                    <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters</p>
                  </div>
                ) : (
                <div className="space-y-6">
                    {(Array.isArray(filteredBundledFeedback) ? filteredBundledFeedback : []).map((bundle) => (
                    <div key={bundle.id} className="border border-border rounded-lg p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className="font-medium flex items-center space-x-2">
                            <Package className="h-4 w-4" />
                            <span>{bundle.studentName}</span>
                          </h4>
                          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <span>{bundle.department || 'N/A'}</span>
                            <span>•</span>
                            <span>{bundle.batchYear || 'N/A'}</span>
                            <span>•</span>
                            <span>Section {bundle.studentSection}</span>
                            <span>•</span>
                            <span>{bundle.teacherFeedbacks.length} teachers evaluated</span>
                            <span>•</span>
                            <span>{new Date(bundle.submittedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <Badge variant="outline">
                          Avg: {((bundle.teacherFeedbacks || []).reduce((sum, tf) => sum + tf.overallRating, 0) / (bundle.teacherFeedbacks || []).length).toFixed(1)}/10
                        </Badge>
                      </div>
                      
                      <div className="space-y-4">
                        {(Array.isArray(bundle.teacherFeedbacks) ? bundle.teacherFeedbacks : []).map((tf, index) => (
                          <div key={index} className="bg-muted/20 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <h5 className="font-medium">{tf.teacherName}</h5>
                                <p className="text-sm text-muted-foreground">{tf.subject}</p>
                              </div>
                              <Badge variant="secondary">
                                {tf.overallRating}/10
                              </Badge>
                            </div>
                            
                            {/* Question Categories Performance */}
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-3">
                              {(Array.isArray(tf.questionRatings) ? tf.questionRatings : []).slice(0, 5).map((qr, qIndex) => (
                                <div key={qIndex} className="text-xs">
                                  <div className="font-medium truncate">
                                    {FEEDBACK_QUESTIONS.find(q => q.id === qr.questionId)?.category}
                                  </div>
                                  <div className="text-primary font-semibold">{qr.rating}/10</div>
                                </div>
                              ))}
                            </div>
                            
                            {/* Detailed Feedback */}
                            {tf.detailedFeedback && (
                              <div className="mb-2">
                                <p className="text-xs font-medium text-muted-foreground mb-1">Detailed Feedback:</p>
                                <p className="text-sm bg-background rounded p-2">{tf.detailedFeedback}</p>
                              </div>
                            )}
                            
                            {/* Suggestions */}
                            <div>
                              <p className="text-xs font-medium text-muted-foreground mb-1">Suggestions:</p>
                              <p className="text-sm bg-background rounded p-2">{tf.suggestions}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subjects">
            <Card className="card-academic">
              <CardHeader>
                <CardTitle>Subject Performance Analysis</CardTitle>
                <CardDescription>Comprehensive analysis with question-wise breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(subjectPerformance)
                    .sort(([,a], [,b]) => (b.total / b.count) - (a.total / a.count))
                    .map(([subject, stats]) => {
                      const avgRating = (stats.total / stats.count).toFixed(1);
                      const ratingColor = Number(avgRating) >= 8 ? 'success' : Number(avgRating) >= 6 ? 'warning' : 'destructive';
                      
                      return (
                        <div key={subject} className="p-4 border border-border rounded-lg">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="font-medium">{subject}</h4>
                              <p className="text-sm text-muted-foreground">{stats.count} comprehensive evaluations</p>
                            </div>
                            <Badge variant={ratingColor === 'success' ? 'default' : 'secondary'}>
                              {avgRating}/10
                            </Badge>
                          </div>
                          
                          {/* Question Categories Performance for this subject */}
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                            {FEEDBACK_QUESTIONS.slice(0, 5).map((question, qIndex) => (
                              <div key={qIndex} className="text-xs p-2 bg-muted/20 rounded">
                                <div className="font-medium truncate">{question.category}</div>
                                <div className="text-primary">Avg Rating</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  {Object.keys(subjectPerformance).length === 0 && (
                    <p className="text-muted-foreground text-center py-8">
                      No subject data available yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="faculty">
            <Card className="card-academic">
              <CardHeader>
                <CardTitle>Faculty Performance Summary</CardTitle>
                <CardDescription>10-question analysis for teaching effectiveness</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(facultyPerformance)
                    .sort(([,a], [,b]) => (b.total / b.count) - (a.total / a.count))
                    .map(([faculty, stats]) => {
                      const avgRating = (stats.total / stats.count).toFixed(1);
                      const subjectCount = stats.subjects.size;
                      
                      return (
                        <div key={faculty} className="p-4 border border-border rounded-lg">
                          <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="font-medium">{faculty}</h4>
                            <p className="text-sm text-muted-foreground">
                              {stats.count} comprehensive evaluations • {subjectCount} subject{subjectCount > 1 ? 's' : ''}
                            </p>
                          </div>
                          <Badge variant={Number(avgRating) >= 7 ? 'default' : 'secondary'}>
                            {avgRating}/10
                          </Badge>
                          </div>
                          
                          {/* Teaching aspects breakdown */}
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                            {FEEDBACK_QUESTIONS.slice(0, 5).map((question, qIndex) => (
                              <div key={qIndex} className="text-xs p-2 bg-muted/20 rounded">
                                <div className="font-medium truncate">{question.category}</div>
                                <div className="text-primary">Performance</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  {Object.keys(facultyPerformance).length === 0 && (
                    <p className="text-muted-foreground text-center py-8">
                      No faculty data available yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>


          <TabsContent value="trends">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="card-academic">
                <CardHeader>
                  <CardTitle>Department Insights</CardTitle>
                  <CardDescription>Comprehensive teaching effectiveness metrics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="text-center p-6 bg-success/5 rounded-lg border border-success/20">
                    <div className="text-2xl font-bold text-success mb-2">
                      {totalFeedback > 0 ? Math.round((excellentRatings / totalFeedback) * 100) : 0}%
                    </div>
                    <p className="text-sm text-success/80">Excellence Rate</p>
                    <p className="text-xs text-muted-foreground mt-1">Overall ratings 8+ out of 10</p>
                  </div>
                  
                  <div className="text-center p-6 bg-primary/5 rounded-lg border border-primary/20">
                    <div className="text-2xl font-bold text-primary mb-2">{averageRating}</div>
                    <p className="text-sm text-primary/80">Department Average</p>
                    <p className="text-xs text-muted-foreground mt-1">Across all 10 evaluation criteria</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="card-academic">
                <CardHeader>
                  <CardTitle>Participation Summary</CardTitle>
                  <CardDescription>Student engagement metrics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Total Student Participation</span>
                    <Badge variant="outline">{totalFeedback} comprehensive evaluations</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Section A Participation</span>
                    <Badge variant="outline">{sectionA} students</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Section B Participation</span>
                    <Badge variant="outline">{sectionB} students</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Subjects Evaluated</span>
                    <Badge variant="outline">{Object.keys(subjectPerformance).length} subjects</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Faculty Members Reviewed</span>
                    <Badge variant="outline">{Object.keys(facultyPerformance).length} faculty</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Evaluation Criteria</span>
                    <Badge variant="outline">{FEEDBACK_QUESTIONS.length} questions</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <ReportViewer 
              userRole="principal" 
              departments={departments}
              batchYears={batchYears}
              onReportGenerated={loadManagementData}
            />
          </TabsContent>

          {/* HOD Management Tab */}
          <TabsContent value="hods">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5" />
                    HOD Management
                  </CardTitle>
                  <CardDescription>Create and manage Head of Department accounts</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">HOD Accounts</h3>
                    <Dialog open={isHODDialogOpen} onOpenChange={setIsHODDialogOpen}>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Add HOD
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Create New HOD Account</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="hod-username">Username</Label>
                              <Input
                                id="hod-username"
                                value={newHOD.username}
                                onChange={(e) => setNewHOD(prev => ({ ...prev, username: e.target.value }))}
                                placeholder="Enter username"
                              />
                            </div>
                            <div>
                              <Label htmlFor="hod-password">Password</Label>
                              <div className="relative">
                                <Input
                                  id="hod-password"
                                  type={showPassword ? "text" : "password"}
                                  value={newHOD.password}
                                  onChange={(e) => setNewHOD(prev => ({ ...prev, password: e.target.value }))}
                                  placeholder="Enter password"
                                  className="pr-10"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                  onClick={() => setShowPassword(!showPassword)}
                                >
                                  {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                  ) : (
                                    <Eye className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                Must be 8+ characters with uppercase, lowercase, digit, and special character
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="hod-name">Full Name</Label>
                              <Input
                                id="hod-name"
                                value={newHOD.name}
                                onChange={(e) => setNewHOD(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="Enter full name"
                              />
                            </div>
                            <div>
                              <Label htmlFor="hod-department">Department (Optional)</Label>
                              <Select value={newHOD.department} onValueChange={(value) => setNewHOD(prev => ({ ...prev, department: value }))}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select department (optional)" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">No Department</SelectItem>
                                  {(Array.isArray(departments) ? departments : []).map((dept) => (
                                    <SelectItem key={dept.id} value={dept.code}>
                                      {dept.name} ({dept.code})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <p className="text-xs text-muted-foreground mt-1">
                                You can assign the HOD to a department later if needed
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="hod-email">Email (Optional)</Label>
                              <Input
                                id="hod-email"
                                type="email"
                                value={newHOD.email || ''}
                                onChange={(e) => setNewHOD(prev => ({ ...prev, email: e.target.value }))}
                                placeholder="Enter email address"
                              />
                            </div>
                            <div>
                              <Label htmlFor="hod-phone">Phone (Optional)</Label>
                              <Input
                                id="hod-phone"
                                value={newHOD.phone || ''}
                                onChange={(e) => setNewHOD(prev => ({ ...prev, phone: e.target.value }))}
                                placeholder="Enter phone number"
                              />
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setIsHODDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button onClick={handleCreateHOD}>
                            Create HOD
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                  
                  <div className="border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Username</TableHead>
                          <TableHead>Department</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(Array.isArray(hods) ? hods : []).map((hod) => (
                          <TableRow key={hod.id}>
                            <TableCell>{hod.name}</TableCell>
                            <TableCell>{hod.username}</TableCell>
                            <TableCell>
                              {hod.department ? (
                                <Badge variant="outline">{hod.department}</Badge>
                              ) : (
                                <span className="text-muted-foreground">Not Assigned</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={hod.is_active ? 'default' : 'secondary'}>
                                {hod.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleEditHOD(hod)}
                                >
                                  <Pencil className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                                {hod.department ? (
                                  <Button 
                                    variant="secondary" 
                                    size="sm"
                                    onClick={() => handleUnassignHODFromDepartment(hod.id)}
                                  >
                                    <UserMinus className="h-4 w-4 mr-1" />
                                    Unassign
                                  </Button>
                                ) : (
                                  <Select onValueChange={(deptCode) => handleAssignHODToDepartment(hod.id, deptCode)}>
                                    <SelectTrigger className="w-32">
                                      <SelectValue placeholder="Assign" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {(Array.isArray(departments) ? departments : []).filter(dept => !dept.hod_id).map((dept) => (
                                        <SelectItem key={dept.id} value={dept.code}>
                                          {dept.code}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                                <Button 
                                  variant="destructive" 
                                  size="sm"
                                  onClick={() => handleDeactivateHOD(hod)}
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Deactivate
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Department Management Tab */}
          <TabsContent value="departments">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    Department Management
                  </CardTitle>
                  <CardDescription>Create and manage academic departments</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">Departments</h3>
                    <Dialog open={isDepartmentDialogOpen} onOpenChange={setIsDepartmentDialogOpen}>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Department
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Create New Department</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="dept-name">Department Name</Label>
                            <Input
                              id="dept-name"
                              value={newDepartment.name}
                              onChange={(e) => setNewDepartment(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="e.g., Computer Science Engineering"
                            />
                          </div>
                          <div>
                            <Label htmlFor="dept-code">Department Code</Label>
                            <Input
                              id="dept-code"
                              value={newDepartment.code}
                              onChange={(e) => setNewDepartment(prev => ({ ...prev, code: e.target.value }))}
                              placeholder="e.g., CSE"
                            />
                          </div>
                          <div>
                            <Label htmlFor="dept-hod">Assign HOD (Optional)</Label>
                            <Select value={newDepartment.hod_id} onValueChange={(value) => setNewDepartment(prev => ({ ...prev, hod_id: value }))}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select HOD to assign" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No HOD assigned</SelectItem>
                                {(Array.isArray(hods) ? hods : []).map((hod) => (
                                  <SelectItem key={hod.id} value={hod.id}>
                                    {hod.name} ({hod.username})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground mt-1">
                              You can assign an existing HOD or create one later
                            </p>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setIsDepartmentDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button onClick={handleCreateDepartment}>
                            Create Department
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                  
                  <div className="border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Code</TableHead>
                          <TableHead>HOD</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(Array.isArray(departments) ? departments : []).map((dept) => (
                          <TableRow key={dept.id}>
                            <TableCell>{dept.name}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{dept.code}</Badge>
                            </TableCell>
                            <TableCell>
                              {dept.hod?.name || 'Not Assigned'}
                              {dept.hod && (
                                <div className="text-xs text-muted-foreground">
                                  ({dept.hod.username})
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleEditDepartment(dept)}
                                >
                                  <Pencil className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                                {dept.hod_id ? (
                                  <Button 
                                    variant="secondary" 
                                    size="sm"
                                    onClick={() => {
                                      if (dept.hod_id) {
                                        handleUnassignHODFromDepartment(dept.hod_id);
                                      }
                                    }}
                                  >
                                    <UserMinus className="h-4 w-4 mr-1" />
                                    Unassign HOD
                                  </Button>
                                ) : (
                                  <Select onValueChange={(hodId) => handleAssignDepartmentToHOD(dept.id, hodId)}>
                                    <SelectTrigger className="w-32">
                                      <SelectValue placeholder="Assign HOD" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {(Array.isArray(hods) ? hods : []).filter(hod => !hod.department).map((hod) => (
                                        <SelectItem key={hod.id} value={hod.id}>
                                          {hod.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                                <Button 
                                  variant="destructive" 
                                  size="sm"
                                  onClick={() => handleDeleteDepartment(dept)}
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Batch Year Management Tab */}
          <TabsContent value="batches">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" />
                    Batch Year Management
                  </CardTitle>
                  <CardDescription>Create batch years and manage sections</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Create Batch Year */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Create Batch Year</h3>
                      <Dialog open={isBatchYearDialogOpen} onOpenChange={setIsBatchYearDialogOpen}>
                        <DialogTrigger asChild>
                          <Button className="w-full">
                            <Plus className="h-4 w-4 mr-2" />
                            Add Batch Year
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create New Batch Year</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="batch-year">Year Range</Label>
                              <Input
                                id="batch-year"
                                value={newBatchYear.year_range}
                                onChange={(e) => setNewBatchYear(prev => ({ ...prev, year_range: e.target.value }))}
                                placeholder="e.g., 2024-2028"
                              />
                            </div>
                            <div>
                              <Label htmlFor="batch-dept">Department</Label>
                              <Select value={newBatchYear.department} onValueChange={(value) => setNewBatchYear(prev => ({ ...prev, department: value }))}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select department" />
                                </SelectTrigger>
                                <SelectContent>
                                  {(Array.isArray(departments) ? departments : []).map((dept) => (
                                    <SelectItem key={dept.id} value={dept.code}>
                                      {dept.name} ({dept.code})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>Sections (Automatically assigned A, B, C - you can modify)</Label>
                              <div className="flex gap-2 flex-wrap mt-2">
                                {['A', 'B', 'C', 'D'].map((section) => (
                                  <label key={section} className="flex items-center space-x-2">
                                    <input
                                      type="checkbox"
                                      checked={newBatchYear.sections.includes(section as 'A' | 'B' | 'C' | 'D')}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          setNewBatchYear(prev => ({
                                            ...prev,
                                            sections: [...prev.sections, section as 'A' | 'B' | 'C' | 'D']
                                          }));
                                        } else {
                                          setNewBatchYear(prev => ({
                                            ...prev,
                                            sections: (Array.isArray(prev.sections) ? prev.sections : []).filter(s => s !== section)
                                          }));
                                        }
                                      }}
                                      className="rounded"
                                    />
                                    <span className="text-sm">Section {section}</span>
                                  </label>
                                ))}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                Sections A, B, C are automatically selected. You can modify this selection as needed.
                              </p>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setIsBatchYearDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button onClick={handleCreateBatchYear}>
                              Create Batch Year
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>

                    {/* Add Sections */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Add Sections to Batch Year</h3>
                      <div className="flex gap-2">
                        <Dialog open={isSectionsDialogOpen} onOpenChange={setIsSectionsDialogOpen}>
                          <DialogTrigger asChild>
                            <Button className="flex-1">
                              <Plus className="h-4 w-4 mr-2" />
                              Manage Sections (Advanced)
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Add Sections to Batch Year</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="select-batch">Select Batch Year</Label>
                                <Select value={selectedBatchYear} onValueChange={setSelectedBatchYear}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select batch year" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {(Array.isArray(batchYears) ? batchYears : []).map((batch) => (
                                      <SelectItem key={batch.id} value={batch.id}>
                                        {batch.year_range} {batch.department}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label>Sections</Label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                  {(Array.isArray(newSections) ? newSections : []).map((section) => (
                                    <Badge key={section} variant="secondary" className="px-2 py-1">
                                      Section {section}
                                      <button 
                                        type="button" 
                                        className="ml-2 text-muted-foreground hover:text-foreground"
                                        onClick={() => removeSection(section)}
                                      >
                                        ×
                                      </button>
                                    </Badge>
                                  ))}
                                </div>
                                <Button variant="outline" onClick={addSection} className="w-full">
                                  Add Section
                                </Button>
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setIsSectionsDialogOpen(false)}>
                                Cancel
                              </Button>
                              <Button onClick={handleAddSections}>
                                Add Sections
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            const batchId = prompt('Enter Batch Year ID to add sections:');
                            if (batchId) {
                              setSelectedBatchYear(batchId);
                              handleAddSectionsSimple();
                            }
                          }}
                          className="flex-1"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Quick Add Sections
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-4">Batch Years Overview</h3>
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Year Range</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Sections</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(Array.isArray(batchYears) ? batchYears : []).map((batch) => (
                            <TableRow key={batch.id}>
                              <TableCell>{batch.year_range}</TableCell>
                              <TableCell>{batch.department}</TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  {(Array.isArray(batch.sections) ? batch.sections : []).map((section) => (
                                    <Badge key={section} variant="outline">
                                      {section}
                                    </Badge>
                                  ))}
                                  {(!batch.sections || batch.sections.length === 0) && (
                                    <Badge variant="secondary">No sections</Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => {
                                      const sectionsInput = prompt(`Add sections to ${batch.year_range} ${batch.department} (e.g., A,B,C):`);
                                      if (sectionsInput && sectionsInput.trim()) {
                                        apiService.addSectionsSimple(batch.id, sectionsInput.trim())
                                          .then(response => {
                                            if (response.success) {
                                              toast.success('Sections added successfully');
                                              loadManagementData();
                                            } else {
                                              toast.error(response.message || 'Failed to add sections');
                                            }
                                          })
                                          .catch(error => {
                                            console.error('Error adding sections:', error);
                                            toast.error('Failed to add sections');
                                          });
                                      }
                                    }}
                                  >
                                    Add Sections
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleEditBatchYear(batch)}
                                  >
                                    <Pencil className="h-4 w-4 mr-1" />
                                    Edit
                                  </Button>
                                  <Button 
                                    variant="destructive" 
                                    size="sm"
                                    onClick={() => handleDeleteBatchYear(batch)}
                                  >
                                    <Trash2 className="h-4 w-4 mr-1" />
                                    Delete
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit Department Dialog */}
      <Dialog open={isEditDepartmentDialogOpen} onOpenChange={setIsEditDepartmentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Department</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-dept-name">Department Name</Label>
              <Input
                id="edit-dept-name"
                value={editingDepartment?.name || ''}
                onChange={(e) => setEditingDepartment(prev => prev ? {...prev, name: e.target.value} : null)}
                placeholder="e.g., Computer Science Engineering"
              />
            </div>
            <div>
              <Label htmlFor="edit-dept-code">Department Code</Label>
              <Input
                id="edit-dept-code"
                value={editingDepartment?.code || ''}
                onChange={(e) => setEditingDepartment(prev => prev ? {...prev, code: e.target.value} : null)}
                placeholder="e.g., CSE"
              />
            </div>
            <div>
              <Label htmlFor="edit-dept-hod">Assign HOD (Optional)</Label>
              <Select 
                value={editingDepartment?.hod_id || ''} 
                onValueChange={(value) => setEditingDepartment(prev => prev ? {...prev, hod_id: value} : null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select HOD to assign" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No HOD assigned</SelectItem>
                  {(Array.isArray(hods) ? hods : []).map((hod) => (
                    <SelectItem key={hod.id} value={hod.id}>
                      {hod.name} ({hod.username})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                You can assign an existing HOD or create one later
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDepartmentDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateDepartment}>
              Update Department
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit HOD Dialog */}
      <Dialog open={isEditHODDialogOpen} onOpenChange={setIsEditHODDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit HOD</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-hod-username">Username</Label>
              <Input
                id="edit-hod-username"
                value={editingHOD?.username || ''}
                onChange={(e) => setEditingHOD((prev: any) => prev ? {...prev, username: e.target.value} : null)}
                placeholder="Enter username"
              />
            </div>
            <div>
              <Label htmlFor="edit-hod-password">Password (optional)</Label>
              <div className="relative">
                <Input
                  id="edit-hod-password"
                  type={showPassword ? "text" : "password"}
                  value={editingHOD?.password || ''}
                  onChange={(e) => setEditingHOD((prev: any) => prev ? {...prev, password: e.target.value} : null)}
                  placeholder="Enter new password (leave blank to keep current)"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="edit-hod-name">Full Name</Label>
              <Input
                id="edit-hod-name"
                value={editingHOD?.name || ''}
                onChange={(e) => setEditingHOD((prev: any) => prev ? {...prev, name: e.target.value} : null)}
                placeholder="Enter full name"
              />
            </div>
            <div>
              <Label htmlFor="edit-hod-department">Department</Label>
              <Select 
                value={editingHOD?.department || ''} 
                onValueChange={(value) => setEditingHOD((prev: any) => prev ? {...prev, department: value} : null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {(Array.isArray(departments) ? departments : []).map((dept) => (
                    <SelectItem key={dept.id} value={dept.code}>
                      {dept.name} ({dept.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-hod-email">Email (Optional)</Label>
              <Input
                id="edit-hod-email"
                type="email"
                value={editingHOD?.email || ''}
                onChange={(e) => setEditingHOD((prev: any) => prev ? {...prev, email: e.target.value} : null)}
                placeholder="Enter email address"
              />
            </div>
            <div>
              <Label htmlFor="edit-hod-phone">Phone (Optional)</Label>
              <Input
                id="edit-hod-phone"
                value={editingHOD?.phone || ''}
                onChange={(e) => setEditingHOD((prev: any) => prev ? {...prev, phone: e.target.value} : null)}
                placeholder="Enter phone number"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditHODDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateHOD}>
              Update HOD
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Batch Year Dialog */}
      <Dialog open={isEditBatchYearDialogOpen} onOpenChange={setIsEditBatchYearDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Batch Year</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-batch-year">Year Range</Label>
              <Input
                id="edit-batch-year"
                value={editingBatchYear?.year_range || ''}
                onChange={(e) => setEditingBatchYear(prev => prev ? {...prev, year_range: e.target.value} : null)}
                placeholder="e.g., 2024-2028"
              />
            </div>
            <div>
              <Label htmlFor="edit-batch-department">Department</Label>
              <Select 
                value={editingBatchYear?.department || ''} 
                onValueChange={(value) => setEditingBatchYear(prev => prev ? {...prev, department: value} : null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {(Array.isArray(departments) ? departments : []).map((dept) => (
                    <SelectItem key={dept.id} value={dept.code}>
                      {dept.name} ({dept.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sections</Label>
              <div className="flex gap-2 flex-wrap">
                {editingBatchYear?.sections?.map((section) => (
                  <Badge key={section} variant="outline" className="flex items-center gap-1">
                    {section}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0"
                      onClick={() => setEditingBatchYear((prev: BatchYear | null) => prev ? {
                        ...prev,
                        sections: (Array.isArray(prev.sections) ? prev.sections : []).filter(s => s !== section)
                      } : null)}
                    >
                      ×
                    </Button>
                  </Badge>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const section = prompt('Enter section letter (A, B, C, D):');
                  if (section && ['A', 'B', 'C', 'D'].includes(section.toUpperCase())) {
                    const upperSection = section.toUpperCase() as 'A' | 'B' | 'C' | 'D';
                    if (!editingBatchYear?.sections?.includes(upperSection)) {
                      setEditingBatchYear((prev: BatchYear | null) => prev ? {
                        ...prev,
                        sections: [...(prev.sections || []), upperSection] as ('A' | 'B' | 'C' | 'D')[]
                      } : null);
                    } else {
                      toast.error('Section already added');
                    }
                  }
                }}
                className="mt-2"
              >
                Add Section
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditBatchYearDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateBatchYear}>
              Update Batch Year
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrincipalDashboard;