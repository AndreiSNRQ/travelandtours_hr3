import React, { useState } from 'react';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import axios from "axios";
import {toast} from "react-hot-toast";
import {Button} from "@/components/ui/button";
import { hr3 } from "@/api/hr3";


export default function UpdateClaims({ open, onOpenChange, editRow, setEditRow, onSave }) {
    const [status, setStatus] = useState(editRow?.status || 'pending');
    const [remarks, setRemarks] = useState(editRow?.remarks || '');
    const [zoomedImage, setZoomedImage] = useState(null);
    const [openRejectDialog, setOpenRejectDialog] = useState(false);

    // Use editRow instead of selectedClaim
    const handleSubmit = async (newStatus) => {
        if (!editRow || !editRow.id) {
            toast.error('No claim selected or claim ID missing.');
            return;
        }
        try {
            await axios.put(`${hr3.backend.api.claims_requests}/${editRow.id}`, {
                status: newStatus,
                remarks: newStatus === 'rejected' ? remarks : '',
            });
            toast.success(`Claim request ${newStatus === 'approved' ? 'Approved' : 'Rejected'}!`);
            if (onSave) {
                onSave({ ...editRow, status: newStatus, remarks: newStatus === 'rejected' ? remarks : '' });
            }
        } catch (error) {
            toast.error('Failed to update claim status.');
        }
        setEditRow(null);
        setRemarks('');
        onOpenChange(false);
    };

    return (
        <>
            {/* Claim Details Dialog */}
            <Dialog open={open} onOpenChange={() => onOpenChange(false)}>
                <DialogContent className="min-w-3xl rounded-2xl shadow-lg">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold">Claim Details</DialogTitle>
                        <DialogDescription>Review and take action on this claim</DialogDescription>
                    </DialogHeader>
                    {editRow && (
                        <div className="grid grid-cols-2 gap-6 mt-4">
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-1"><span className="font-semibold">Employee:</span><span>{editRow.employee_name}</span></div>
                                <div className="grid grid-cols-2 gap-1"><span className="font-semibold">Type:</span><span>{editRow.type}</span></div>
                                <div className="grid grid-cols-2 gap-1"><span className="font-semibold">Date:</span><span>{editRow.date}</span></div>
                                <div className="grid grid-cols-2 gap-1"><span className="font-semibold">Amount:</span><span>₱{editRow.amount}</span></div>
                                <div className="grid grid-cols-2 gap-1"><span className="font-semibold">Reason:</span><span>{editRow.reason}</span></div>
                                <div className="grid grid-cols-2 gap-1"><span className="font-semibold">Remarks:</span><span>{editRow.remarks || ''}</span></div>

                            </div>
                            <div className="border rounded-xl p-4 bg-muted/30">
                                <p className="font-semibold mb-2">Document</p>
                                {editRow && editRow.id ? (
                                    <div className="cursor-pointer relative group" onClick={() => setZoomedImage(`${hr3.backend.uri}/api/claims-requests/${editRow.id}/document`)}>
                                        <img src={`${hr3.backend.uri}/api/claims-requests/${editRow.id}/document`} alt="Document" className="w-full h-auto rounded-lg object-contain max-h-[280px] blur-sm group-hover:blur-none transition-all duration-300" />
                                        <div className="absolute inset-0 flex items-center justify-center opacity-100 group-hover:opacity-0 transition-opacity duration-300 rounded-lg pointer-events-none">
                                            <span className="bg-white/80 px-3 py-1 rounded-full text-sm font-medium">Click to view clearly</span>
                                        </div>
                                    </div>
                                ) : (
                                    <span>No document uploaded</span>
                                )}
                            </div>
                        </div>
                    )}
                    <DialogFooter className="mt-6">
                        <Button
                            disabled={editRow?.status !== 'pending'}
                            onClick={async () => await handleSubmit('approved')}
                            className="bg-blue-500 hover:bg-blue-600 text-white"
                        >
                            Approve
                        </Button>
                        <Button
                            disabled={editRow?.status !== 'pending'}
                            onClick={() => {
                                setRemarks(editRow?.remarks || '');
                                setOpenRejectDialog(true);
                            }}
                            className="bg-red-500 hover:bg-red-600 text-white"
                        >
                            Reject
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Zoom Image Dialog */}
            <Dialog open={!!zoomedImage} onOpenChange={() => setZoomedImage(null)}>
                <DialogContent className="max-w-4xl p-0 bg-transparent border-0 shadow-none">
                    <img src={zoomedImage || ""} alt="Zoomed Receipt" className="w-full h-auto rounded-lg object-contain max-h-[90vh] mx-auto" />
                </DialogContent>
            </Dialog>

            {/* Reject Dialog */}
            <Dialog open={openRejectDialog} onOpenChange={() => setOpenRejectDialog(false)}>
                <DialogContent className="min-w-md rounded-2xl shadow-lg">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold">Mark as Rejected</DialogTitle>
                        <DialogDescription>Are you sure you want to mark this claim as rejected?</DialogDescription>
                    </DialogHeader>
                    <div className="p-4">
                        <Textarea
                            value={remarks}
                            onChange={e => setRemarks(e.target.value)}
                            placeholder="Enter remarks for rejection"
                            className="min-h-[120px]"
                        />
                    </div>
                    <DialogFooter>
                        <Button onClick={() => setOpenRejectDialog(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={async () => {
                                await handleSubmit('rejected');
                                setOpenRejectDialog(false);
                            }}
                            className="bg-red-500 hover:bg-red-600 text-white"
                            disabled={!remarks}
                        >
                            Mark as Rejected
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}