import TableClient from './components/TableClient';
import { listRows } from '../lib/sheets/repo';

export default async function Page() {
  const data = await listRows();
  return <TableClient initial={data} />;
}
