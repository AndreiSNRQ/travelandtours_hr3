import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
  TableFooter,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"

export function ApprovedView({ employee, open, onOpenChange }) {
  const [status, setStatus] = React.useState(Array.isArray(employee) ? employee[0]?.status || 'pending' : employee?.status || 'pending');
  const [isEditing, setIsEditing] = React.useState(false);

  // Function to update timesheet status
  const updateRequestStatus = async () => {
    try {
      toast.success(`Status updated to ${status}`);
    } catch (error) {
      console.error('Error updating request status:', error);
      toast.error('Failed to update status');
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-[fit-content]">
        <DialogHeader className="min-w-full">
          <DialogTitle>{Array.isArray(employee) ? employee[0]?.name : employee?.name}</DialogTitle>
          <DialogDescription>
            <Table className="">
              <TableHeader>
                Approved Timesheet
              </TableHeader>
              <TableHead>
                <TableRow className="font-normal">
                  <TableHead>Date</TableHead>
                  <TableHead>Time-In</TableHead>
                  <TableHead>Start Break</TableHead>
                  <TableHead>End Break</TableHead>
                  <TableHead>Time-Out</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Over Time</TableHead>
                </TableRow>

                <TableRow className="font-normal min-w-full">
                  <TableCell>
                    {Array.isArray(employee) ? employee[0]?.date : employee?.date}
                  </TableCell>
                  <TableCell>
                    {Array.isArray(employee) ? employee[0]?.clock_in : employee?.clock_in}
                  </TableCell>
                  <TableCell>
                    {Array.isArray(employee) ? employee[0]?.break_start : employee?.break_start}
                  </TableCell>
                  <TableCell>
                    {Array.isArray(employee) ? employee[0]?.break_end : employee?.break_end}
                  </TableCell>
                  <TableCell>
                    {Array.isArray(employee) ? employee[0]?.clock_out : employee?.clock_out}
                  </TableCell>
                  <TableCell>
                    {Array.isArray(employee) ? employee[0]?.total : employee?.total}
                  </TableCell>
                  <TableCell>
                    {Array.isArray(employee) ? employee[0]?.over_time : employee?.over_time}
                  </TableCell>
                </TableRow>
              </TableHead>
            </Table>
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}