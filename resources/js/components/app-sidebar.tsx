import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    Building2,
    ClipboardList,
    ClipboardCheck,
    FileText,
    History,
    LayoutGrid,
    QrCode,
    ScanLine,
    School,
    Table2,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import assignments from '@/routes/admin/assignments';
import classes from '@/routes/admin/classes';
import school from '@/routes/admin/school';
import subjects from '@/routes/admin/subjects';
import users from '@/routes/admin/users';
import attendance from '@/routes/attendance';
import reports from '@/routes/reports';
import student from '@/routes/student';
import teacher from '@/routes/teacher';
import type { Auth, NavItem } from '@/types';

const homeNavItem: NavItem = {
    title: 'Beranda',
    href: dashboard(),
    icon: LayoutGrid,
};

const staffNavItems: NavItem[] = [
    homeNavItem,
    { title: 'Kelas & QR', href: teacher.class(), icon: QrCode },
    { title: 'Rekap Absensi', href: reports.index(), icon: Table2 },
    {
        title: 'Persetujuan Izin',
        href: attendance.requests.review.page(),
        icon: ClipboardCheck,
    },
];

const studentNavItems: NavItem[] = [
    homeNavItem,
    { title: 'Scan QR', href: student.scan(), icon: ScanLine },
    { title: 'Ajukan Izin', href: student.permission(), icon: FileText },
    { title: 'Riwayat Kehadiran', href: student.history(), icon: History },
];

const adminNavItems: NavItem[] = [
    { title: 'Pengguna', href: users.index(), icon: Users },
    { title: 'Kelas', href: classes.index(), icon: School },
    { title: 'Mata Pelajaran', href: subjects.index(), icon: BookOpen },
    {
        title: 'Penugasan Mengajar',
        href: assignments.index(),
        icon: ClipboardList,
    },
    { title: 'Sekolah', href: school.edit(), icon: Building2 },
];

export function AppSidebar() {
    const { auth } = usePage<{ auth?: Auth }>().props;
    const role = auth?.user?.role;
    const items =
        role === 'TEACHER' || role === 'ADMIN'
            ? staffNavItems
            : studentNavItems;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={items} />
                {role === 'ADMIN' && (
                    <NavMain items={adminNavItems} label="Kelola Data" />
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
