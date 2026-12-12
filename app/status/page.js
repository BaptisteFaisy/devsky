import StatusPage from './StatusPage.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: { absolute: 'System status · Devsky' },
  description: 'Live status of the Devsky API, VM creation, the R630 server and the CI runner, measured every minute.',
};

export default function Page() {
  return <StatusPage lang="en" />;
}
