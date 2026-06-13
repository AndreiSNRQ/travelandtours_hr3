import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { hr3 } from '@/api/hr3';
import { Button } from '@/components/ui/button';
import { toast } from 'react-hot-toast';
import { RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

export default function GlobalSyncStatus() {
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [autoChecked, setAutoChecked] = useState(false);

  // Auto-check sync status on mount
  useEffect(() => {
    if (!autoChecked) {
      checkStatus();
      setAutoChecked(true);
    }
  }, [autoChecked]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const response = await axios.post(hr3.backend.api.sync_employees);
      
      if (response.data.success) {
        toast.success(`Sync completed! Added: ${response.data.stats.added}, Updated: ${response.data.stats.updated}, Deleted: ${response.data.stats.deleted}`);
        checkStatus(); // Refresh status after sync
      } else {
        toast.error('Sync failed: ' + response.data.message);
      }
    } catch (error) {
      console.error('Sync error:', error);
      toast.error('Failed to sync: ' + (error.response?.data?.message || error.message));
    } finally {
      setSyncing(false);
    }
  };

  const checkStatus = async () => {
    try {
      const response = await axios.get(hr3.backend.api.sync_status);
      if (response.data.success) {
        setSyncStatus(response.data);
      }
    } catch (error) {
      console.error('Status check error:', error);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-white shadow-lg rounded-lg p-3 border">
      {syncStatus && (
        <div className="flex items-center gap-2 text-sm">
          {syncStatus.in_sync ? (
            <>
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-green-700">
                {syncStatus.hr3_employee_count} employees synced
              </span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 text-orange-500" />
              <span className="text-orange-700">
                Out of sync: HR3 ({syncStatus.hr3_employee_count}) ≠ HR4 ({syncStatus.hr4_employee_count})
              </span>
            </>
          )}
        </div>
      )}
      
      <Button 
        onClick={handleSync} 
        disabled={syncing}
        variant="outline"
        size="sm"
        className="ml-2"
      >
        <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
        {syncing ? 'Syncing...' : 'Sync HR4'}
      </Button>
    </div>
  );
}
