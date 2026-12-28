import type { getRequests } from './queries';
import { codeSearchText, type Role } from './format';

type Row = Awaited<ReturnType<typeof getRequests>>[number];
/** Everything a request can be found by. The top bar and the lists share this, so they always find the same ones. */
const textOf = (role: Role, r: Row, q: string) => [codeSearchText(r.id, q), r.title, role === 'admin' ? r.client.name : r.category?.name ?? '', r.plant.name, r.plant.city, ...(role === 'employee' ? [] : r.team.map(t => t.name))].join(' ').toLowerCase();
export function findRequests(role: Role, rows: Row[], q: string) {
  const needle = q.trim().toLowerCase();
  return needle ? rows.filter(r => textOf(role, r, needle).includes(needle)) : rows;
}

/** One row of the top bar's matches. */
export type Match = Pick<Row, 'id' | 'title' | 'status' | 'serviceId'> & { client: string | null; place: string; category: string; categoryId?: string; color?: string; team: string[] };
export type Matches = { total: number; items: Match[] };
export const toMatch = (role: Role, r: Row): Match => ({
  id: r.id, title: r.title, status: r.status, serviceId: r.serviceId, client: role === 'admin' ? r.client.name : null, place: `${r.plant.name}, ${r.plant.city}`,
  category: role === 'admin' ? '' : r.category?.name ?? '', categoryId: r.category?.id, color: r.category?.color, team: role === 'employee' ? [] : r.team.map(t => t.name),
});
