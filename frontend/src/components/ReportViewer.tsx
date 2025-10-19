import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Download, Eye, Filter, Calendar, FileText, FileSpreadsheet, File } from "lucide-react";
import { apiService } from "@/services/api";
import { toast } from "sonner";
import { Department, BatchYear } from "@/types/feedback";

interface ReportViewerProps {
  userRole: string;
  departments: Department[];
  batchYears: BatchYear[];
  onReportGenerated?: () => void;
}

interface Report {
  id: string;
  report_name: string;
  department: string;
  batch_year: string;
  section: string;
  generated_by: string;
  generated_at: string;
  report_type: string;
  metadata: any;
}

interface ReportPreview {
  report_id: string;
  report_name: string;
  report_type: string;
  preview_data: any[];
  total_rows: number;
  columns: string[];
}

const ReportViewer = ({ userRole, departments, batchYears, onReportGenerated }: ReportViewerProps) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [previewData, setPreviewData] = useState<ReportPreview | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState({
    department: 'all',
    batch_year: 'all',
    section: 'all',
    report_type: 'all',
    generated_by: 'all',
    date_from: '',
    date_to: ''
  });

  // Load reports on component mount
  useEffect(() => {
    loadReports();
  }, []);

  // Apply filters when filter state changes
  useEffect(() => {
    applyFilters();
  }, [reports, filters]);

  const loadReports = async () => {
    try {
      setIsLoading(true);
      const response = await apiService.getReportHistory(filters);
      if (response.success && response.data?.reports) {
        setReports(response.data.reports);
      } else {
        setReports([]);
      }
    } catch (error) {
      console.error('Error loading reports:', error);
      toast.error('Failed to load reports');
      setReports([]);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...reports];

    if (filters.department && filters.department !== 'all') {
      filtered = filtered.filter(report => report.department === filters.department);
    }
    if (filters.batch_year && filters.batch_year !== 'all') {
      filtered = filtered.filter(report => report.batch_year === filters.batch_year);
    }
    if (filters.section && filters.section !== 'all') {
      filtered = filtered.filter(report => report.section === filters.section);
    }
    if (filters.report_type && filters.report_type !== 'all') {
      filtered = filtered.filter(report => report.report_type === filters.report_type);
    }
    if (filters.generated_by && filters.generated_by !== 'all') {
      filtered = filtered.filter(report => 
        report.generated_by.toLowerCase().includes(filters.generated_by.toLowerCase())
      );
    }
    if (filters.date_from) {
      filtered = filtered.filter(report => 
        new Date(report.generated_at) >= new Date(filters.date_from)
      );
    }
    if (filters.date_to) {
      filtered = filtered.filter(report => 
        new Date(report.generated_at) <= new Date(filters.date_to)
      );
    }

    setFilteredReports(filtered);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      department: 'all',
      batch_year: 'all',
      section: 'all',
      report_type: 'all',
      generated_by: 'all',
      date_from: '',
      date_to: ''
    });
  };

  const handlePreview = async (reportId: string) => {
    try {
      setIsLoading(true);
      const response = await apiService.getReportPreview(reportId);
      if (response.success && response.data) {
        setPreviewData(response.data);
        setIsPreviewOpen(true);
      } else {
        toast.error('Failed to load report preview');
      }
    } catch (error) {
      console.error('Error loading report preview:', error);
      toast.error('Failed to load report preview');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (reportId: string, reportName: string, reportType: string) => {
    try {
      const blob = await apiService.downloadReport(reportId);
      const fileExtension = reportType === 'excel' ? 'xlsx' : reportType;
      apiService.downloadFileFromBlob(blob, `${reportName}.${fileExtension}`);
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download report');
    }
  };

  const getReportIcon = (reportType: string) => {
    switch (reportType) {
      case 'csv':
        return <FileText className="h-4 w-4" />;
      case 'excel':
        return <FileSpreadsheet className="h-4 w-4" />;
      case 'pdf':
        return <File className="h-4 w-4" />;
      default:
        return <File className="h-4 w-4" />;
    }
  };

  const getReportTypeColor = (reportType: string) => {
    switch (reportType) {
      case 'csv':
        return 'bg-green-100 text-green-800';
      case 'excel':
        return 'bg-blue-100 text-blue-800';
      case 'pdf':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Report Filters
          </CardTitle>
          <CardDescription>Filter reports by department, batch year, section, and other criteria</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="department-filter">Department</Label>
              <Select value={filters.department} onValueChange={(value) => handleFilterChange('department', value)}>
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
              <Label htmlFor="batch-filter">Batch Year</Label>
              <Select value={filters.batch_year} onValueChange={(value) => handleFilterChange('batch_year', value)}>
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
              <Label htmlFor="section-filter">Section</Label>
              <Select value={filters.section} onValueChange={(value) => handleFilterChange('section', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Sections" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sections</SelectItem>
                  <SelectItem value="A">Section A</SelectItem>
                  <SelectItem value="B">Section B</SelectItem>
                  <SelectItem value="C">Section C</SelectItem>
                  <SelectItem value="D">Section D</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="type-filter">Report Type</Label>
              <Select value={filters.report_type} onValueChange={(value) => handleFilterChange('report_type', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="generated-by-filter">Generated By</Label>
              <Input
                id="generated-by-filter"
                placeholder="Search by HOD name"
                value={filters.generated_by}
                onChange={(e) => handleFilterChange('generated_by', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="date-from-filter">Date From</Label>
              <Input
                id="date-from-filter"
                type="date"
                value={filters.date_from}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="date-to-filter">Date To</Label>
              <Input
                id="date-to-filter"
                type="date"
                value={filters.date_to}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <Button variant="outline" onClick={clearFilters} className="w-full">
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reports List */}
      <Card>
        <CardHeader>
          <CardTitle>Generated Reports</CardTitle>
          <CardDescription>
            {filteredReports.length} report{filteredReports.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground mt-2">Loading reports...</p>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-8">
              <File className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No reports found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => (
                <div key={report.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getReportIcon(report.report_type)}
                        <h4 className="font-medium">{report.report_name}</h4>
                        <Badge className={getReportTypeColor(report.report_type)}>
                          {report.report_type.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p><strong>Department:</strong> {report.department}</p>
                        <p><strong>Batch Year:</strong> {report.batch_year}</p>
                        <p><strong>Section:</strong> {report.section}</p>
                        <p><strong>Generated By:</strong> {report.generated_by}</p>
                        <p><strong>Generated At:</strong> {new Date(report.generated_at).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreview(report.id)}
                        disabled={report.report_type === 'pdf'}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(report.id, report.report_name, report.report_type)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Report Preview Modal */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-6xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Report Preview</DialogTitle>
          </DialogHeader>
          {previewData && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {getReportIcon(previewData.report_type)}
                <h3 className="font-medium">{previewData.report_name}</h3>
                <Badge className={getReportTypeColor(previewData.report_type)}>
                  {previewData.report_type.toUpperCase()}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Showing {previewData.preview_data.length} of {previewData.total_rows} rows
              </p>
              <div className="border rounded-lg overflow-auto max-h-96">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {previewData.columns.map((column) => (
                        <TableHead key={column}>{column}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewData.preview_data.map((row, index) => (
                      <TableRow key={index}>
                        {previewData.columns.map((column) => (
                          <TableCell key={column}>
                            {row[column] || '-'}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReportViewer;
