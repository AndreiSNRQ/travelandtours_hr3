import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { hr3 } from "@/api/hr3";

export default function ApproveLeave({ selectedRequest, aiAnalysis, isDialogOpen, setIsDialogOpen, handleApprove, handleReject }) {
  const [zoomedImage, setZoomedImage] = useState(null);
  
  return (
    <>
<Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
  <DialogContent className="max-w-3xl">
    <DialogHeader>
      <DialogTitle>Leave Request Details</DialogTitle>
      <DialogDescription>
        AI-assisted leave request analysis
      </DialogDescription>
    </DialogHeader>
    {selectedRequest && (
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-4">
          {/* Existing request details */}
          <div>
            <label className="font-bold">Employee Name</label>
            <p>{selectedRequest.employee || 'Unknown'}</p>
          </div>
          <div> 
            <label className="font-bold">Leave Type</label> 
            <p>{selectedRequest.leave_type}</p> 
          </div> 
          <div> 
            <label className="font-bold">Start Date</label> 
            <p>{selectedRequest.start_date ? format(new Date(selectedRequest.start_date), 'MMM dd, yyyy') : 'N/A'}</p>
          </div> 
          <div> 
            <label className="font-bold">End Date</label> 
            <p>{selectedRequest.end_date && !isNaN(new Date(selectedRequest.end_date))   
            ? format(new Date(selectedRequest.end_date), 'MMM dd, yyyy') 
            : 'N/A'}</p>
          </div> 
          <div> 
            <label className="font-bold">Reason</label> 
            <p>{selectedRequest.reason}</p> 
          </div>
          
          <div>
            <label className="font-bold">Document</label>
            <div className="mt-2">
              {selectedRequest && selectedRequest.document_path ? (
                <div 
                  className="cursor-pointer relative group border rounded-lg overflow-hidden hover:border-blue-500 transition-colors" 
                  onClick={() => setZoomedImage(`${hr3.backend.uri}/api/leave_request/${selectedRequest.id}/document`)}
                >
                  <img 
                    src={`${hr3.backend.uri}/api/leave_request/${selectedRequest.id}/document`} 
                    alt="Leave Document" 
                    className="w-full h-auto rounded-lg object-contain max-h-[280px] blur-sm group-hover:blur-none transition-all duration-300"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-gray-700 opacity-100 group-hover:opacity-0 text-sm font-medium bg-white/80 px-3 py-1 rounded-full transition-opacity">Click to view clearly</span>
                  </div>
                </div>
              ) : (
                <div className="border border-dashed rounded-lg p-8 text-center">
                  <span className="text-gray-500">No document uploaded</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="bg-slate-50 p-4 rounded-lg space-y-4">
          <h3 className="font-bold text-lg">AI Analysis</h3>
          {aiAnalysis && (
            <>
              <div>
                <label className="font-bold text-sm">Detected Leave Type</label>
                <p className="text-blue-600">{aiAnalysis.leave_type}</p>
              </div>
              <div>
                <label className="font-bold text-sm">Recommendation</label>
                <p className={aiAnalysis.recommendation === 'Approved' ? 
                  'text-green-600' : 'text-yellow-600'}>
                  {aiAnalysis.recommendation}
                </p>
              </div>
              <div>
                <label className="font-bold text-sm">Confidence Score</label>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-blue-600 h-2.5 rounded-full" 
                    style={{ width: `${aiAnalysis.confidence * 100}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {(aiAnalysis.confidence * 100).toFixed(0)}% confident
                </p>
              </div>
              <div>
                <label className="font-bold text-sm">Analysis</label>
                <p className="text-sm text-gray-600">{aiAnalysis.analysis}</p>
              </div>
            </>
          )}
        </div>
      </div>
    )}
    <DialogFooter>
      <Button variant="default" size="sm" onClick={() => handleApprove(selectedRequest?.id)} disabled={selectedRequest?.status !== "Pending"}>Approve</Button>
      <Button variant="destructive" size="sm" onClick={() => handleReject(selectedRequest?.id)} disabled={selectedRequest?.status !== "Pending"}>Reject</Button>
      <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
        Close
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>

{/* Zoom Image Dialog */}
<Dialog open={!!zoomedImage} onOpenChange={() => setZoomedImage(null)}>
  <DialogContent className="max-w-4xl p-0 bg-transparent border-0 shadow-none">
    <img 
      src={zoomedImage || ""} 
      alt="Zoomed Document" 
      className="w-full h-auto rounded-lg object-contain max-h-[90vh] mx-auto" 
    />
  </DialogContent>
</Dialog>
    </>
  );
}