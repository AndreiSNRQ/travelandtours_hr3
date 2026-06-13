import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import toast from "react-hot-toast";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import AddClaimTypeModal from "@/components/hr3/AddClaimTypeModal";
import AddClaimsPolicyModal from "@/components/hr3/AddClaimsPolicyModal";
import EditClaimsPolicyModal from "@/components/hr3/EditClaimsPolicyModal";
import EditClaimTypeModal from "@/components/hr3/EditClaimTypeModal";
import { 
  ShieldCheck, 
  RefreshCw, 
  Download, 
  Clock, 
  FileText, 
  Calendar,
  Shield,
  CheckCircle,
  ListChecks,
  Plus,
  Search,
  Edit,
  Trash2,
  ChevronDown,
  FileSpreadsheet,
  FileText as FilePdf
} from "lucide-react";

export default function ClaimsPolicy() {
  const [policies, setPolicies] = useState([]);
  const [openTermsDialog, setOpenTermsDialog] = useState(false);
  const [activeTab, setActiveTab] = useState("policy");
  const [isAddPolicyModalOpen, setIsAddPolicyModalOpen] = useState(false);
  const [isAddTypeModalOpen, setIsAddTypeModalOpen] = useState(false);
  const [newPolicy, setNewPolicy] = useState({ name: "", description: "", maxDays: "" });
  const [newType, setNewType] = useState({ name: "", description: "", maxDays: "" });
  const [filterStatus, setFilterStatus] = useState("");
  const [filterName, setFilterName] = useState("");
  const [claimTypes, setClaimTypes] = useState([]);
  const [isAddClaimTypeModalOpen, setIsAddClaimTypeModalOpen] = useState(false);
  const [editPolicyModalOpen, setEditPolicyModalOpen] = useState(false);
  const [editPolicyData, setEditPolicyData] = useState(null);
  const [editTypeModalOpen, setEditTypeModalOpen] = useState(false);
  const [editTypeData, setEditTypeData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const fetchPolicies = async () => {
      try {
        if (!lastUpdated) setLoading(true);
        const response = await axios.get(hr3.backend.api.claims_policy);
        let records = [];
        if (Array.isArray(response.data)) {
          records = response.data;
        } else if (response.data?.data) {
          records = response.data.data;
        }
        setPolicies(records);
        setLastUpdated(new Date().toLocaleString());
        if (lastUpdated) toast.success('Policies loaded successfully');
      } catch (error) {
        console.error("Error fetching claims policies:", error);
        toast.error('Failed to load policies');
        setPolicies([]);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };
    fetchPolicies();
  }, []);

  useEffect(() => {
    const fetchClaimTypes = async () => {
      try {
        if (!lastUpdated) setLoading(true);
        const response = await axios.get(hr3.backend.api.claim_types);
        let records = [];
        if (Array.isArray(response.data)) {
          records = response.data;
        } else if (response.data?.data) {
          records = response.data.data;
        }
        setClaimTypes(records);
      } catch (error) {
        console.error("Error fetching claim types:", error);
        toast.error('Failed to load claim types');
        setClaimTypes([]);
      } finally {
        setLoading(false);
      }
    };
    fetchClaimTypes();
  }, []);

  // Statistics calculations
  const statistics = useMemo(() => {
    const totalPolicies = policies.length;
    const totalTypes = claimTypes.length;
    const activePolicies = policies.filter(p => p.status === 'Active' || p.status === 'active').length;
    
    return {
      totalPolicies,
      totalTypes,
      activePolicies
    };
  }, [policies, claimTypes]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.location.reload();
  };

  const handleExportPDF = () => {
    try {
      setIsExporting(true);
      const doc = new jsPDF();
      
      if (activeTab === 'policy') {
        // Export policies as PDF
        doc.setFontSize(18);
        doc.setTextColor(59, 130, 246);
        doc.text('Claims Policies Report', 14, 20);
        
        const tableData = policies.map(p => [
          p.policy_id?.toString() || '',
          p.policy_name || '',
          p.description || '',
          p.date || ''
        ]);
        
        autoTable(doc, {
          startY: 30,
          head: [['Policy ID', 'Policy Name', 'Description', 'Date']],
          body: tableData,
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246] },
        });
        
        doc.save(`claims_policies_${new Date().toISOString().split('T')[0]}.pdf`);
      } else {
        // Export claim types as PDF
        doc.setFontSize(18);
        doc.setTextColor(59, 130, 246);
        doc.text('Claim Types Report', 14, 20);
        
        const tableData = claimTypes.map(t => [
          t.claim_name || '',
          t.eligibility || '',
          t.document || '',
          t.description || ''
        ]);
        
        autoTable(doc, {
          startY: 30,
          head: [['Claim Name', 'Eligibility', 'Document Required', 'Description']],
          body: tableData,
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246] },
        });
        
        doc.save(`claim_types_${new Date().toISOString().split('T')[0]}.pdf`);
      }
      
      toast.success('Exported to PDF successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExport = () => {
    try {
      setIsExporting(true);
      
      if (activeTab === 'policy') {
        // Export policies
        const csvContent = [
          ['Policy ID', 'Policy Name', 'Description', 'Date'],
          ...policies.map(p => [
            p.policy_id || '',
            p.policy_name || '',
            p.description || '',
            p.date || ''
          ])
        ].map(row => row.join(',')).join('\\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `claims_policies_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        // Export claim types
        const csvContent = [
          ['Claim Name', 'Eligibility', 'Document Required', 'Description'],
          ...claimTypes.map(t => [
            t.claim_name || '',
            t.eligibility || '',
            t.document || '',
            t.description || ''
          ])
        ].map(row => row.join(',')).join('\\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `claim_types_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
      
      toast.success('Data exported successfully');
    } catch (error) {
      toast.error('Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  const handleView = (policy) => {
    toast(`Viewing: ${policy.policyName}`);
  };
  const handleUpdate = (policy) => {
    toast(`Updating: ${policy.policyName}`);
  };
  const handleDelete = (policy) => {
    if (confirm(`Delete ${policy.policyName}?`)) {
      setPolicies((prev) => prev.filter((p) => p.id !== policy.id));
    }
  };
  const handleAddPolicy = (e) => {
    e.preventDefault();
    setPolicies([
      ...policies,
      {
        id: policies.length + 1,
        name: newPolicy.name,
        eligibility: newPolicy.eligibility,
        duration: newPolicy.duration,
        pay: newPolicy.pay,
        note: newPolicy.note,
        status: "Active",
        maxDays: newPolicy.maxDays
      }
    ]);
    setIsAddPolicyModalOpen(false);
    setNewPolicy({ name: "", description: "", maxDays: "" });
  };
    const handleAddTypePolicy = (e) => {
    e.preventDefault();
    setPolicies([
      ...policies,
      {
        id: policies.length + 1,
        name: newPolicy.name,
        eligibility: newPolicy.eligibility,
        duration: newPolicy.duration,
        pay: newPolicy.pay,
        note: newPolicy.note,
        status: "Active",
        maxDays: newPolicy.maxDays
      }
    ]);
  
    setIsAddPolicyModalOpen(false);
    setNewPolicy({ name: "", description: "", maxDays: "" });
    };
  const handleAddType = (e) => {
    e.preventDefault();
    setIsAddTypeModalOpen(false);
    setNewType({ name: "", description: "", maxDays: "" });
  };
  
  const [claimTypeData, setClaimTypeData] = useState({
        claim_name: "",
        eligibility: "",
        document: "",
        description: "",
        date: ""
      });
      const handleClaimTypeSubmit = async (claimTypeData) => {
        try {
          await axios.post(hr3.backend.api.claim_types, claimTypeData);
          toast.success("Claim type added successfully");
          // Refresh claim types list
          const response = await axios.get(hr3.backend.api.claim_types);
          setClaimTypes(response.data);
          setIsAddClaimTypeModalOpen(false);
        } catch (error) {
          toast.error("Failed to add claim type");
          setIsAddClaimTypeModalOpen(false);
        }
      };
  const [policyData, setPolicyData] = useState({
    policy_name: "",
    description: "",
    date: ""
  });
  
  const handleClaimsPolicySubmit = async (e) => {
    e.preventDefault();
    // Validation
    if (!policyData.policy_name || !policyData.date) {
      toast.error("Policy name and date are required.");
      return;
    }
    // Date format validation (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(policyData.date)) {
      toast.error("Date must be in YYYY-MM-DD format.");
      return;
    }
    try {
      await axios.post(hr3.backend.api.claims_policy, policyData);
      setIsAddPolicyModalOpen(false);
      setPolicyData({ policy_name: "", description: "", date: "" });
      toast.success("Claims policy added successfully");
      // Optionally fetch updated list
      const response = await axios.get(hr3.backend.api.claims_policy);
      setPolicies(response.data);
    } catch (error) {
      console.error("Error storing claims policy:", error);
      toast.error("Failed to add claims policy");
    }
  };
  const handleReimbursementTypeSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(hr3.backend.api.claims_policy, reimbursementTypeData);
      // Optionally fetch updated list or show success
      setIsAddTypeModalOpen(false);
      setReimbursementTypeData({ reimbursement_name: "", eligibility: "", coverage: "", document: "", description: "" });
    } catch (error) {
      console.error("Error storing reimbursement type:", error);
      // Optionally show error to user
    }
  };

    // Move these inside the ClaimsPolicy component
  const handleEditPolicySubmit = async (form) => {
    if (!editPolicyData) return;
    try {
      await axios.put(`${hr3.backend.api.claims_policy}/${editPolicyData.id}`, form);
      setEditPolicyModalOpen(false);
      // Optionally refresh data here
      const response = await axios.get(hr3.backend.api.claims_policy);
      setPolicies(response.data);
    } catch (error) {
      console.error("Error updating claims policy:", error);
    }
  };

  const handleEditTypeSubmit = async (form) => {
    if (!editTypeData) return;
    try {
      await axios.put(`${hr3.backend.api.claim_types}/${editTypeData.id}`, form);
      setEditTypeModalOpen(false);
      // Optionally refresh data here
      const response = await axios.get(hr3.backend.api.claim_types);
      setClaimTypes(response.data);
      toast.success("Claim type updated successfully");
    } catch (error) {
      console.error("Error updating claim type:", error);
    }
  };

  return (
    <div className="space-y-4 md:space-y-6 p-2 sm:p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Claims Policy Management</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Manage claims policies and types
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap w-full sm:w-auto">
          {lastUpdated && (
            <Badge variant="outline" className="gap-2 text-xs hidden sm:inline-flex">
              <Clock className="w-3 h-3" />
              <span className="hidden md:inline">Last updated:</span> {lastUpdated}
            </Badge>
          )}
          <Button
            onClick={handleRefresh}
            disabled={isRefreshing}
            variant="outline"
            size="sm"
            className="gap-1 sm:gap-2 flex-1 sm:flex-none"
          >
            <RefreshCw className={`w-3 h-3 sm:w-4 sm:h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                disabled={isExporting}
                variant="outline"
                size="sm"
                className="gap-1 sm:gap-2 flex-1 sm:flex-none"
              >
                <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Export'}</span>
                <span className="sm:hidden">{isExporting ? '...' : 'Export'}</span>
                <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExport} disabled={isExporting}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Export to CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF} disabled={isExporting}>
                <FilePdf className="w-4 h-4 mr-2" />
                Export to PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-blue-500 shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Total Policies</p>
                <p className="text-3xl font-bold">{statistics.totalPolicies}</p>
                <p className="text-xs text-muted-foreground">Active claims policies</p>
              </div>
              <div className="p-3 rounded-full bg-linear-to-r from-blue-50 to-transparent">
                <Shield className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500 shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Claim Types</p>
                <p className="text-3xl font-bold">{statistics.totalTypes}</p>
                <p className="text-xs text-muted-foreground">Available claim types</p>
              </div>
              <div className="p-3 rounded-full bg-linear-to-r from-green-50 to-transparent">
                <ListChecks className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500 shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Active Policies</p>
                <p className="text-3xl font-bold">{statistics.activePolicies}</p>
                <p className="text-xs text-muted-foreground">Currently active</p>
              </div>
              <div className="p-3 rounded-full bg-linear-to-r from-purple-50 to-transparent">
                <CheckCircle className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="policy" onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="w-full grid grid-cols-2"> 
          <TabsTrigger className="hover:border-black text-xs sm:text-sm" value="policy">
            <span className="hidden sm:inline">Claims Policies</span>
            <span className="sm:hidden">Policies</span>
          </TabsTrigger>
          <TabsTrigger className="hover:border-black text-xs sm:text-sm" value="types">
            <span className="hidden sm:inline">Claims Types</span>
            <span className="sm:hidden">Types</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="policy" className="space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mb-4" />
              <p className="text-muted-foreground">Loading policies...</p>
            </div>
          ) : (
            <Card className="border-l-4 border-l-blue-500 shadow-md">
              <CardHeader className="bg-linear-to-r from-blue-50 to-transparent border-b">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    <CardTitle className="text-base sm:text-lg">
                      <span className="hidden sm:inline">Claims Policies</span>
                      <span className="sm:hidden">Policies</span>
                      <Badge variant="outline" className="ml-2 sm:ml-3 text-xs">
                        {policies.length}
                      </Badge>
                    </CardTitle>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-none">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                      <input
                        type="text"
                        placeholder="Search..."
                        className="border rounded-full pl-9 sm:pl-10 pr-4 py-1.5 sm:py-2 w-full sm:w-48 md:w-64 text-sm"
                        value={filterName}
                        onChange={(e) => setFilterName(e.target.value)}
                      />
                    </div>
                    <Button onClick={() => setIsAddPolicyModalOpen(true)} size="sm" className="gap-1 sm:gap-2 w-full sm:w-auto">
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4" /> 
                      <span className="hidden sm:inline">Add Policy</span>
                      <span className="sm:hidden">Add</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background">
                      <TableRow>
                        <TableHead className="font-semibold text-xs sm:text-sm">#</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm">Policy Name</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm hidden md:table-cell">Description</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm">Date</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {policies.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 sm:py-12">
                            <Shield className="w-8 h-8 sm:w-12 sm:h-12 text-muted-foreground mx-auto mb-3 sm:mb-4" />
                            <p className="text-base sm:text-lg font-medium">No policies found</p>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                              Add new claims policies using the button above
                            </p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        policies
                          .filter(policy => 
                            !filterName || 
                            policy.policy_name?.toLowerCase().includes(filterName.toLowerCase())
                          )
                          .map((policy, idx) => (
                            <TableRow key={policy.policy_id || idx} className="hover:bg-muted/50 transition-colors">
                              <TableCell className="font-medium text-xs sm:text-sm">{policy.policy_id}</TableCell>
                              <TableCell className="min-w-30">
                                <Badge variant="outline" className="font-medium text-xs">
                                  {policy.policy_name}
                                </Badge>
                              </TableCell>
                              <TableCell className="max-w-md hidden md:table-cell">
                                <p className="truncate text-xs sm:text-sm">{policy.description}</p>
                              </TableCell>
                              <TableCell className="min-w-25">
                                <div className="flex items-center gap-1 sm:gap-2">
                                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                                  <span className="text-xs sm:text-sm">{policy.date}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center justify-end gap-1 sm:gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="gap-1 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 h-7 sm:h-8 px-2 sm:px-3"
                                    onClick={() => {
                                      setEditPolicyData({ ...policy, id: policy.policy_id });
                                      setEditPolicyModalOpen(true);
                                    }}
                                  >
                                    <Edit className="w-3 h-3 sm:w-4 sm:h-4" /> 
                                    <span className="hidden sm:inline text-xs">Edit</span>
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="gap-1 hover:bg-red-50 hover:text-red-700 hover:border-red-300 h-7 sm:h-8 px-2 sm:px-3"
                                  >
                                    <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" /> 
                                    <span className="hidden sm:inline text-xs">Delete</span>
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        <TabsContent value="types" className="space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-green-600 mb-4" />
              <p className="text-muted-foreground">Loading claim types...</p>
            </div>
          ) : (
            <Card className="border-l-4 border-l-green-500 shadow-md">
              <CardHeader className="bg-linear-to-r from-green-50 to-transparent border-b">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <ListChecks className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                    <CardTitle className="text-base sm:text-lg">
                      <span className="hidden sm:inline">Claim Types</span>
                      <span className="sm:hidden">Types</span>
                      <Badge variant="outline" className="ml-2 sm:ml-3 text-xs">
                        {claimTypes.length}
                      </Badge>
                    </CardTitle>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-none">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                      <input
                        type="text"
                        placeholder="Search..."
                        className="border rounded-full pl-9 sm:pl-10 pr-4 py-1.5 sm:py-2 w-full sm:w-48 md:w-64 text-sm"
                        value={filterName}
                        onChange={(e) => setFilterName(e.target.value)}
                      />
                    </div>
                    <Button onClick={() => setIsAddTypeModalOpen(true)} size="sm" className="gap-1 sm:gap-2 w-full sm:w-auto">
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4" /> 
                      <span className="hidden sm:inline">Add Type</span>
                      <span className="sm:hidden">Add</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background">
                      <TableRow>
                        <TableHead className="font-semibold text-xs sm:text-sm">Name</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm hidden lg:table-cell">Eligibility</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm hidden md:table-cell">Document</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm hidden xl:table-cell">Description</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {claimTypes.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 sm:py-12">
                            <ListChecks className="w-8 h-8 sm:w-12 sm:h-12 text-muted-foreground mx-auto mb-3 sm:mb-4" />
                            <p className="text-base sm:text-lg font-medium">No claim types found</p>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                              Add new claim types using the button above
                            </p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        claimTypes
                          .filter(type => 
                            !filterName || 
                            type.claim_name?.toLowerCase().includes(filterName.toLowerCase())
                          )
                          .map((type, idx) => (
                            <TableRow key={type.id || idx} className="hover:bg-muted/50 transition-colors">
                              <TableCell className="min-w-30">
                                <Badge variant="outline" className="font-medium text-xs">
                                  {type.claim_name}
                                </Badge>
                              </TableCell>
                              <TableCell className="max-w-xs hidden lg:table-cell">
                                <p className="truncate text-xs sm:text-sm">{type.eligibility}</p>
                              </TableCell>
                              <TableCell className="max-w-xs hidden md:table-cell">
                                <div className="flex items-center gap-1 sm:gap-2">
                                  <FileText className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                                  <p className="truncate text-xs sm:text-sm">{type.document}</p>
                                </div>
                              </TableCell>
                              <TableCell className="max-w-md hidden xl:table-cell">
                                <p className="truncate text-xs sm:text-sm">{type.description}</p>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center justify-end gap-1 sm:gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="gap-1 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 h-7 sm:h-8 px-2 sm:px-3"
                                    onClick={() => {
                                      setEditTypeData({ ...type, id: type.id || type.claim_type_id });
                                      setEditTypeModalOpen(true);
                                    }}
                                  >
                                    <Edit className="w-3 h-3 sm:w-4 sm:h-4" /> 
                                    <span className="hidden sm:inline text-xs">Edit</span>
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="gap-1 hover:bg-red-50 hover:text-red-700 hover:border-red-300 h-7 sm:h-8 px-2 sm:px-3"
                                  >
                                    <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" /> 
                                    <span className="hidden sm:inline text-xs">Delete</span>
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
      
      <AddClaimTypeModal
        open={isAddTypeModalOpen}
        onOpenChange={setIsAddTypeModalOpen}
        onSubmit={e => {
          e.preventDefault();
          handleClaimTypeSubmit(claimTypeData);
        }}
        claimTypeData={claimTypeData}
        setClaimTypeData={setClaimTypeData}
      />
      <AddClaimsPolicyModal
        open={isAddPolicyModalOpen}
        onOpenChange={setIsAddPolicyModalOpen}
        onSubmit={handleClaimsPolicySubmit}
        policyData={policyData}
        setPolicyData={setPolicyData}
      />
      
      {/* Place modals at the root of the ClaimsPolicy component's JSX */}
<EditClaimsPolicyModal
  open={editPolicyModalOpen}
  onOpenChange={setEditPolicyModalOpen}
  policyData={editPolicyData}
  setPolicyData={setEditPolicyData} // <-- Add this line
  onSubmit={handleEditPolicySubmit}
/>
{editPolicyModalOpen && editPolicyData && !editPolicyData.id ? (
  <div className="text-red-600 font-bold">Policy ID is missing. Cannot update.</div>
) : null}
      <EditClaimTypeModal
        open={editTypeModalOpen}
        onOpenChange={setEditTypeModalOpen}
        claimTypeData={editTypeData}
        onSubmit={handleEditTypeSubmit}
      />
    </div>
  );
}

