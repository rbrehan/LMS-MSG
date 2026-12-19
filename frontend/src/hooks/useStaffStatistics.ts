import React, { useCallback, useEffect, useState } from "react";
import { backendClient } from "../api/backendClient";

interface StaffStatistics {
  total: number;
  admin: number;
  principal: number;
  accountant: number;
  teacher: number;
}

const EMPTY_STATS: StaffStatistics = {
  total: 0,
  admin: 0,
  principal: 0,
  accountant: 0,
  teacher: 0,
};

export function useStaffStatistics() {
  const [staffStats, setStaffStats] =
    useState<StaffStatistics>(EMPTY_STATS);

  const [loading, setLoading] = useState(true);

  const refreshStaffStatistics = useCallback(async () => {
    try {
      const result = await backendClient.getDashboardSummary();

      setStaffStats(result.staff ?? EMPTY_STATS);
    } catch (error) {
      console.error("Staff statistics error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStaffStatistics();

    const handleRefresh = () => {
      void refreshStaffStatistics();
    };

    window.addEventListener(
      "cms:staff-updated",
      handleRefresh
    );

    return () => {
      window.removeEventListener(
        "cms:staff-updated",
        handleRefresh
      );
    };
  }, [refreshStaffStatistics]);

  return {
    staffStats,
    loading,
    refreshStaffStatistics,
  };
}