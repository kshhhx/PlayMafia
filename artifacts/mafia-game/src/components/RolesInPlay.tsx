import type { RoleId } from "@/types";
import { getRoleDisplayName, getRoleFaction } from "@/lib/utils";

interface RoleEntry {
  roleId: RoleId;
  count: number;
}

interface RolesInPlayProps {
  activeRoles: RoleEntry[];
}

export function RolesInPlay({ activeRoles }: RolesInPlayProps) {
  if (activeRoles.length === 0) return null;

  const sortByName = (a: RoleEntry, b: RoleEntry) =>
    getRoleDisplayName(a.roleId).localeCompare(getRoleDisplayName(b.roleId));

  const civilianRoles = activeRoles.filter((r) => getRoleFaction(r.roleId) === "civilian").sort(sortByName);
  const mafiaRoles = activeRoles.filter((r) => getRoleFaction(r.roleId) === "mafia").sort(sortByName);

  return (
    <div className="noir-card p-4 space-y-3">
      <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
        Roles in Play
      </div>

      {civilianRoles.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[hsl(120_30%_45%)] text-xs noir-type uppercase tracking-wide">
            Civilians
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {civilianRoles.map((r) => (
              <div key={r.roleId} className="flex items-center justify-between text-sm">
                <span className="text-[hsl(40_30%_70%)]">{getRoleDisplayName(r.roleId)}</span>
                {r.count > 1 && (
                  <span className="text-[hsl(35_15%_40%)] text-xs">×{r.count}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {mafiaRoles.length > 0 && (
        <div className="space-y-1.5">
          <div className="blood-text text-xs noir-type uppercase tracking-wide">
            Mafia
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {mafiaRoles.map((r) => (
              <div key={r.roleId} className="flex items-center justify-between text-sm">
                <span className="text-[hsl(40_30%_70%)]">{getRoleDisplayName(r.roleId)}</span>
                {r.count > 1 && (
                  <span className="text-[hsl(35_15%_40%)] text-xs">×{r.count}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
