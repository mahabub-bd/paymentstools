import type { Metadata } from 'next';
import AdminPanel from '../../components/AdminPanel';

export const metadata: Metadata = {
  title: 'Admin Panel',
  description: 'Payment Workbench administration dashboard.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminPage() {
  return <AdminPanel />;
}
