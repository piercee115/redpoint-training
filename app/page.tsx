import { getAllModules, getGroupedModules, getStaffTrackGroups } from "@/lib/modules";
import { HomeClientActions } from "@/components/home-client-actions";
import { StaffProgressCard } from "@/components/staff-progress-card";
import { StationHubGrid } from "@/components/station-hub-grid";

export default function HomePage() {
  const modules = getAllModules();
  const groups = getGroupedModules();
  const staffTrackGroups = getStaffTrackGroups();

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-12 pt-2">
      {/* Header, Progress & Search Hero */}
      <div className="text-center space-y-5 max-w-xl mx-auto">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-100 tracking-tight">
            Staff Knowledge Base
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Quick guides, step-by-step procedures, and instant solutions for climbing gym operations.
          </p>
        </div>

        {/* Dynamic Staff Progress & Certification Card */}
        <StaffProgressCard />

        <HomeClientActions />
      </div>

      {/* Operational Stations with Locked Modules Drawer */}
      <StationHubGrid
        groups={groups}
        staffTrackGroups={staffTrackGroups}
        totalModulesCount={modules.length}
      />
    </div>
  );
}

