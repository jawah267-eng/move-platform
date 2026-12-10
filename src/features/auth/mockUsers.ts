import type { MockUser } from '@/features/auth/types'

// Demo credentials: renter@aera.travel / Renter123; office@aera.travel / Office123;
// admin@aera.travel / Admin123; dispute@aera.travel / Dispute123.
// Passwords are stored in plain text for this demo only and are not suitable for production.
export const mockUsers: MockUser[] = [
  {
    id: 'usr_demo_renter',
    name: 'Rana Haddad',
    email: 'renter@aera.travel',
    phone: '+963 944 000 001',
    password: 'Renter123',
    role: 'renter',
  },
  {
    id: 'usr_demo_office',
    name: 'AERA Rental Office',
    email: 'office@aera.travel',
    phone: '+963 944 000 002',
    password: 'Office123',
    role: 'office',
  },
  {
    id: 'usr_demo_admin',
    name: 'AERA Admin',
    email: 'admin@aera.travel',
    phone: '+963 944 000 003',
    password: 'Admin123',
    role: 'admin',
  },
  {
    id: 'usr_demo_dispute',
    name: 'AERA Dispute Desk',
    email: 'dispute@aera.travel',
    phone: '+963 944 000 004',
    password: 'Dispute123',
    role: 'dispute',
  },
]
