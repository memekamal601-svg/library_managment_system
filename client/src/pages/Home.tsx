import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Archive,
  ArrowDownToLine,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  BookMarked,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  FileText,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Role = "admin" | "librarian" | "student";
type View = "overview" | "books" | "students" | "loans" | "reservations" | "reports" | "settings";
type BookStatus = "Available" | "Borrowed" | "Reserved";

type Book = {
  id: number;
  title: string;
  author: string;
  category: string;
  isbn: string;
  year: number;
  copies: number;
  status: BookStatus;
};

type Student = {
  id: number;
  name: string;
  studentId: string;
  department: string;
  email: string;
  phone: string;
  active: boolean;
};

type Loan = {
  id: number;
  bookId: number;
  studentId: number;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
};

type Reservation = {
  id: number;
  bookId: number;
  studentId: number;
  date: string;
  status: "Pending" | "Ready" | "Cancelled";
};

type Session = { name: string; role: Role };

const today = "2026-12-05";
const todayLabel = "05 Dec 2026";

const seedBooks: Book[] = [
  { id: 1, title: "Database System Concepts", author: "Abraham Silberschatz", category: "Computer Science", isbn: "9780073523323", year: 2019, copies: 4, status: "Available" },
  { id: 2, title: "Clean Code", author: "Robert C. Martin", category: "Software Engineering", isbn: "9780132350884", year: 2008, copies: 2, status: "Borrowed" },
  { id: 3, title: "Introduction to Algorithms", author: "Thomas H. Cormen", category: "Computer Science", isbn: "9780262033848", year: 2022, copies: 3, status: "Available" },
  { id: 4, title: "The Pragmatic Programmer", author: "David Thomas", category: "Software Engineering", isbn: "9780135957059", year: 2019, copies: 2, status: "Reserved" },
  { id: 5, title: "Computer Networks", author: "Andrew S. Tanenbaum", category: "Networks", isbn: "9780132126953", year: 2018, copies: 3, status: "Available" },
  { id: 6, title: "Artificial Intelligence: A Modern Approach", author: "Stuart Russell", category: "Artificial Intelligence", isbn: "9780134610993", year: 2021, copies: 2, status: "Borrowed" },
  { id: 7, title: "Operating System Concepts", author: "Peter B. Galvin", category: "Operating Systems", isbn: "9781119456339", year: 2018, copies: 4, status: "Available" },
  { id: 8, title: "Research Methods for Students", author: "John W. Creswell", category: "Research", isbn: "9781506386706", year: 2020, copies: 2, status: "Available" },
];

const seedStudents: Student[] = [
  { id: 1, name: "Mariam Kamal", studentId: "CS-2024-018", department: "Computer Science", email: "mariam@college.edu", phone: "+20 100 221 4411", active: true },
  { id: 2, name: "Omar Hassan", studentId: "CS-2023-044", department: "Information Systems", email: "omar@college.edu", phone: "+20 101 330 8842", active: true },
  { id: 3, name: "Salma Adel", studentId: "IT-2024-007", department: "Information Technology", email: "salma@college.edu", phone: "+20 109 778 1210", active: true },
  { id: 4, name: "Youssef Nabil", studentId: "SE-2022-031", department: "Software Engineering", email: "youssef@college.edu", phone: "+20 111 615 9090", active: true },
  { id: 5, name: "Nour Ali", studentId: "AI-2024-012", department: "Artificial Intelligence", email: "nour@college.edu", phone: "+20 115 287 4602", active: false },
];

const seedLoans: Loan[] = [
  { id: 1, bookId: 2, studentId: 1, borrowDate: "2026-11-18", dueDate: "2026-12-02" },
  { id: 2, bookId: 6, studentId: 2, borrowDate: "2026-11-28", dueDate: "2026-12-12" },
  { id: 3, bookId: 3, studentId: 3, borrowDate: "2026-11-25", dueDate: "2026-12-09", returnDate: "2026-12-03" },
];

const seedReservations: Reservation[] = [
  { id: 1, bookId: 4, studentId: 4, date: "2026-12-03", status: "Pending" },
  { id: 2, bookId: 2, studentId: 3, date: "2026-12-01", status: "Ready" },
];

const navItems: { id: View; label: string; icon: typeof LayoutDashboard; roles: Role[] }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, roles: ["admin", "librarian", "student"] },
  { id: "books", label: "Books catalog", icon: BookOpen, roles: ["admin", "librarian", "student"] },
  { id: "students", label: "Students", icon: Users, roles: ["admin", "librarian"] },
  { id: "loans", label: "Borrowing & returns", icon: ArrowDownToLine, roles: ["admin", "librarian", "student"] },
  { id: "reservations", label: "Reservations", icon: BookMarked, roles: ["admin", "librarian", "student"] },
  { id: "reports", label: "Reports", icon: BarChart3, roles: ["admin", "librarian"] },
  { id: "settings", label: "System settings", icon: Settings, roles: ["admin"] },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function fineFor(loan: Loan) {
  const end = loan.returnDate ?? today;
  const daysLate = Math.max(0, Math.floor((new Date(end).getTime() - new Date(loan.dueDate).getTime()) / 86400000));
  return daysLate * 5;
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function StatusPill({ status }: { status: string }) {
  const style = status.toLowerCase().replace(" ", "-");
  return <span className={cn("status-pill", `status-${style}`)}><span className="status-dot" />{status}</span>;
}

function Modal({ title, eyebrow, onClose, children }: { title: string; eyebrow?: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal-card" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div><span className="eyebrow">{eyebrow ?? "Library desk"}</span><h2>{title}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Login({ onLogin }: { onLogin: (session: Session) => void }) {
  const [role, setRole] = useState<Role>("librarian");
  const roleInfo: Record<Role, { title: string; description: string; icon: typeof ShieldCheck }> = {
    admin: { title: "Administrator", description: "Full system access and reports", icon: ShieldCheck },
    librarian: { title: "Librarian", description: "Books, students, and circulation", icon: Library },
    student: { title: "Student", description: "Search, borrow, and reservations", icon: UserRound },
  };
  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
        <div className="brand-lockup"><div className="brand-mark"><BookOpen size={22} /></div><span>LIBRARY<br /><b>DESK</b></span></div>
        <div className="login-quote"><span className="eyebrow">College library operations</span><h1>Keep the shelves moving.</h1><p>A small, focused system for every book, borrower, and due date.</p></div>
        <div className="visual-footer"><span>COLLEGE LIBRARY</span><span>EST. 2026</span></div>
      </section>
      <section className="login-panel">
        <div className="login-panel-inner">
          <span className="eyebrow">Practical project demo</span><h2>Sign in to Library Desk</h2><p className="muted">Choose a demo role to explore the system.</p>
          <div className="role-grid">{(Object.keys(roleInfo) as Role[]).map((item) => { const info = roleInfo[item]; const Icon = info.icon; return <button key={item} className={cn("role-card", role === item && "selected")} onClick={() => setRole(item)}><span className="role-icon"><Icon size={19} /></span><span><b>{info.title}</b><small>{info.description}</small></span>{role === item && <Check size={17} className="role-check" />}</button>; })}</div>
          <div className="demo-note"><ShieldCheck size={16} /><span>Demo mode is ready with sample data. No external account is required.</span></div>
          <Button className="login-button" onClick={() => { const session = { name: role === "student" ? "Mariam Kamal" : role === "admin" ? "Dr. Hany Salem" : "Nadia Hassan", role }; localStorage.setItem("library-session", JSON.stringify(session)); onLogin(session); }}><span>Enter as {roleInfo[role].title}</span><ArrowRight size={17} /></Button>
          <p className="login-caption">For the practical exam: demonstrate each role from this screen.</p>
        </div>
      </section>
    </main>
  );
}

export default function Home() {
  const [session, setSession] = useState<Session | null>(() => readStorage<Session | null>("library-session", null));
  const [view, setView] = useState<View>("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState<Book[]>(() => readStorage("library-books", seedBooks));
  const [students, setStudents] = useState<Student[]>(() => readStorage("library-students", seedStudents));
  const [loans, setLoans] = useState<Loan[]>(() => readStorage("library-loans", seedLoans));
  const [reservations, setReservations] = useState<Reservation[]>(() => readStorage("library-reservations", seedReservations));
  const [bookModal, setBookModal] = useState<Book | "new" | null>(null);
  const [studentModal, setStudentModal] = useState<Student | "new" | null>(null);
  const [loanModal, setLoanModal] = useState(false);
  const [bookDraft, setBookDraft] = useState<Partial<Book>>({});
  const [studentDraft, setStudentDraft] = useState<Partial<Student>>({});
  const [loanDraft, setLoanDraft] = useState({ bookId: seedBooks[0].id, studentId: seedStudents[0].id });

  useEffect(() => { localStorage.setItem("library-books", JSON.stringify(books)); }, [books]);
  useEffect(() => { localStorage.setItem("library-students", JSON.stringify(students)); }, [students]);
  useEffect(() => { localStorage.setItem("library-loans", JSON.stringify(loans)); }, [loans]);
  useEffect(() => { localStorage.setItem("library-reservations", JSON.stringify(reservations)); }, [reservations]);

  const role = session?.role ?? "librarian";
  const visibleNav = navItems.filter((item) => item.roles.includes(role));
  const filteredBooks = useMemo(() => books.filter((book) => `${book.title} ${book.author} ${book.category} ${book.isbn}`.toLowerCase().includes(query.toLowerCase())), [books, query]);
  const filteredStudents = useMemo(() => students.filter((student) => `${student.name} ${student.studentId} ${student.department}`.toLowerCase().includes(query.toLowerCase())), [students, query]);
  const activeLoans = loans.filter((loan) => !loan.returnDate);
  const overdueLoans = activeLoans.filter((loan) => fineFor(loan) > 0);
  const totalFines = loans.reduce((sum, loan) => sum + fineFor(loan), 0);

  if (!session) return <Login onLogin={setSession} />;

  const names = { admin: "Administrator", librarian: "Librarian", student: "Student" };
  const pageTitle = navItems.find((item) => item.id === view)?.label ?? "Overview";

  const openBook = (book: Book | "new") => { setBookModal(book); setBookDraft(book === "new" ? { status: "Available", copies: 1, year: 2026 } : book); };
  const saveBook = () => {
    if (!bookDraft.title || !bookDraft.author || !bookDraft.category || !bookDraft.isbn) { toast.error("Please complete the book details."); return; }
    if (bookModal === "new") { setBooks((items) => [...items, { id: Math.max(...items.map((item) => item.id), 0) + 1, title: bookDraft.title!, author: bookDraft.author!, category: bookDraft.category!, isbn: bookDraft.isbn!, year: bookDraft.year ?? 2026, copies: bookDraft.copies ?? 1, status: "Available" }]); toast.success("Book added to the catalog."); }
    else if (bookModal) { setBooks((items) => items.map((item) => item.id === bookModal.id ? { ...item, ...bookDraft } as Book : item)); toast.success("Book details updated."); }
    setBookModal(null);
  };
  const deleteBook = (book: Book) => { if (window.confirm(`Delete “${book.title}” from the catalog?`)) { setBooks((items) => items.filter((item) => item.id !== book.id)); toast.success("Book removed from the catalog."); } };

  const openStudent = (student: Student | "new") => { setStudentModal(student); setStudentDraft(student === "new" ? { active: true } : student); };
  const saveStudent = () => {
    if (!studentDraft.name || !studentDraft.studentId || !studentDraft.department || !studentDraft.email) { toast.error("Please complete the student details."); return; }
    if (studentModal === "new") { setStudents((items) => [...items, { id: Math.max(...items.map((item) => item.id), 0) + 1, name: studentDraft.name!, studentId: studentDraft.studentId!, department: studentDraft.department!, email: studentDraft.email!, phone: studentDraft.phone ?? "—", active: true }]); toast.success("Student added."); }
    else if (studentModal) { setStudents((items) => items.map((item) => item.id === studentModal.id ? { ...item, ...studentDraft } as Student : item)); toast.success("Student details updated."); }
    setStudentModal(null);
  };
  const deleteStudent = (student: Student) => { if (window.confirm(`Delete ${student.name}?`)) { setStudents((items) => items.filter((item) => item.id !== student.id)); toast.success("Student removed."); } };

  const borrowBook = () => {
    const book = books.find((item) => item.id === Number(loanDraft.bookId));
    if (!book || book.status !== "Available") { toast.error("This book is not available right now."); return; }
    setLoans((items) => [...items, { id: Math.max(...items.map((item) => item.id), 0) + 1, bookId: book.id, studentId: Number(loanDraft.studentId), borrowDate: today, dueDate: "2026-12-19" }]);
    setBooks((items) => items.map((item) => item.id === book.id ? { ...item, status: "Borrowed" } : item));
    setLoanModal(false); toast.success("Borrowing recorded. Due date: 19 Dec 2026.");
  };
  const returnLoan = (loan: Loan) => { setLoans((items) => items.map((item) => item.id === loan.id ? { ...item, returnDate: today } : item)); setBooks((items) => items.map((item) => item.id === loan.bookId ? { ...item, status: "Available" } : item)); const fine = fineFor(loan); toast.success(fine ? `Book returned. Fine due: $${fine}.` : "Book returned successfully."); };
  const reserveBook = (book: Book) => { const student = students[0]; setReservations((items) => [...items, { id: Math.max(...items.map((item) => item.id), 0) + 1, bookId: book.id, studentId: student.id, date: today, status: "Pending" }]); setBooks((items) => items.map((item) => item.id === book.id ? { ...item, status: "Reserved" } : item)); toast.success("Reservation created for Mariam Kamal."); };
  const updateReservation = (reservation: Reservation, status: Reservation["status"]) => { setReservations((items) => items.map((item) => item.id === reservation.id ? { ...item, status } : item)); toast.success(`Reservation marked ${status.toLowerCase()}.`); };
  const exportReport = () => { const rows = [["Report", "Value"], ["Total books", String(books.length)], ["Available books", String(books.filter((book) => book.status === "Available").length)], ["Active loans", String(activeLoans.length)], ["Overdue loans", String(overdueLoans.length)], ["Total fines", `$${totalFines}`]]; const blob = new Blob([rows.map((row) => row.join(",")).join("\n")], { type: "text/csv" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "library-report.csv"; link.click(); URL.revokeObjectURL(url); toast.success("Report downloaded as CSV."); };

  const bookById = (id: number) => books.find((book) => book.id === id);
  const studentById = (id: number) => students.find((student) => student.id === id);
  const go = (next: View) => { setView(next); setQuery(""); setMobileNav(false); };

  return (
    <div className="app-shell">
      <aside className={cn("sidebar", mobileNav && "sidebar-open")}>
        <div className="sidebar-brand"><div className="brand-mark"><BookOpen size={19} /></div><span>LIBRARY<br /><b>DESK</b></span><button className="mobile-close icon-button" onClick={() => setMobileNav(false)}><X size={17} /></button></div>
        <div className="sidebar-section"><span className="sidebar-label">Workspace</span>{visibleNav.map((item) => { const Icon = item.icon; return <button key={item.id} className={cn("nav-item", view === item.id && "active")} onClick={() => go(item.id)}><Icon size={18} /><span>{item.label}</span>{item.id === "reservations" && reservations.filter((item) => item.status === "Pending").length > 0 && <em>{reservations.filter((item) => item.status === "Pending").length}</em>}</button>; })}</div>
        <div className="sidebar-bottom"><div className="sidebar-tip"><span className="tip-icon"><Clock3 size={16} /></span><div><b>Quick note</b><small>Next due date is 09 Dec.</small></div></div><button className="logout-item" onClick={() => { localStorage.removeItem("library-session"); setSession(null); }}><LogOut size={17} /> Sign out</button></div>
      </aside>
      {mobileNav && <div className="mobile-overlay" onClick={() => setMobileNav(false)} />}
      <main className="main-area">
        <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMobileNav(true)}><Menu size={19} /></button><div className="breadcrumb"><span>Library Desk</span><ArrowRight size={13} /><b>{pageTitle}</b></div><div className="topbar-actions"><div className="top-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the library..." /></div><button className="notification-button" onClick={() => go("reservations")}><Bell size={18} /><span /></button><div className="profile-chip"><span className="avatar">{session.name.split(" ").map((name) => name[0]).join("").slice(0, 2)}</span><div><b>{session.name}</b><small>{names[role]}</small></div><ChevronDown size={14} /></div></div></header>
        <div className="content-area">
          {view === "overview" && <Overview role={role} books={books} students={students} activeLoans={activeLoans} overdueLoans={overdueLoans} totalFines={totalFines} reservations={reservations} bookById={bookById} studentById={studentById} onNavigate={go} />}
          {view === "books" && <BooksView role={role} books={filteredBooks} allBooks={books} loans={loans} onAdd={() => openBook("new")} onEdit={openBook} onDelete={deleteBook} onReserve={reserveBook} />}
          {view === "students" && <StudentsView students={filteredStudents} onAdd={() => openStudent("new")} onEdit={openStudent} onDelete={deleteStudent} />}
          {view === "loans" && <LoansView role={role} loans={loans} books={books} students={students} onBorrow={() => setLoanModal(true)} onReturn={returnLoan} fineFor={fineFor} />}
          {view === "reservations" && <ReservationsView reservations={reservations} bookById={bookById} studentById={studentById} onUpdate={updateReservation} />}
          {view === "reports" && <ReportsView books={books} students={students} loans={loans} reservations={reservations} totalFines={totalFines} overdueLoans={overdueLoans} onExport={exportReport} />}
          {view === "settings" && <SettingsView session={session} />}
        </div>
      </main>
      {bookModal && <Modal eyebrow="Catalog management" title={bookModal === "new" ? "Add a new book" : "Edit book details"} onClose={() => setBookModal(null)}><BookForm draft={bookDraft} setDraft={setBookDraft} onSave={saveBook} onClose={() => setBookModal(null)} /></Modal>}
      {studentModal && <Modal eyebrow="Student directory" title={studentModal === "new" ? "Add a student" : "Edit student details"} onClose={() => setStudentModal(null)}><StudentForm draft={studentDraft} setDraft={setStudentDraft} onSave={saveStudent} onClose={() => setStudentModal(null)} /></Modal>}
      {loanModal && <Modal eyebrow="Circulation desk" title="Record a borrowing" onClose={() => setLoanModal(false)}><div className="form-stack"><label>Book<select value={loanDraft.bookId} onChange={(event) => setLoanDraft({ ...loanDraft, bookId: Number(event.target.value) })}>{books.filter((book) => book.status === "Available").map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}</select></label><label>Student<select value={loanDraft.studentId} onChange={(event) => setLoanDraft({ ...loanDraft, studentId: Number(event.target.value) })}>{students.filter((student) => student.active).map((student) => <option key={student.id} value={student.id}>{student.name} · {student.studentId}</option>)}</select></label><div className="due-preview"><Clock3 size={16} /><span>Due date <b>19 Dec 2026</b> · 14 day loan period</span></div><div className="modal-actions"><Button variant="outline" onClick={() => setLoanModal(false)}>Cancel</Button><Button onClick={borrowBook}><Check size={16} />Confirm borrowing</Button></div></div></Modal>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>; }

function Overview({ role, books, students, activeLoans, overdueLoans, totalFines, reservations, bookById, studentById, onNavigate }: { role: Role; books: Book[]; students: Student[]; activeLoans: Loan[]; overdueLoans: Loan[]; totalFines: number; reservations: Reservation[]; bookById: (id: number) => Book | undefined; studentById: (id: number) => Student | undefined; onNavigate: (view: View) => void }) {
  const stats = [{ label: "Catalog titles", value: books.length, note: `${books.filter((book) => book.status === "Available").length} available now`, icon: BookOpen, tone: "blue" }, { label: "Active students", value: students.filter((student) => student.active).length, note: `${students.length} registered profiles`, icon: Users, tone: "teal" }, { label: "Active loans", value: activeLoans.length, note: `${overdueLoans.length} need attention`, icon: ArrowDownToLine, tone: "amber" }, { label: "Outstanding fines", value: `$${totalFines}`, note: "Based on $5 per late day", icon: CircleDollarSign, tone: "rose" }];
  return <><PageHeading eyebrow={`Good morning, ${role}`} title="Library overview" description="A calm view of everything moving through the library today." action={<Button onClick={() => onNavigate("loans")}><Plus size={16} />New borrowing</Button>} /><div className="stat-grid">{stats.map((stat) => { const Icon = stat.icon; return <div className="stat-card" key={stat.label}><div className={cn("stat-icon", `tone-${stat.tone}`)}><Icon size={19} /></div><div><span>{stat.label}</span><strong>{stat.value}</strong><small>{stat.note}</small></div></div>; })}</div><div className="dashboard-grid"><section className="panel feature-panel"><div className="panel-head"><div><span className="eyebrow">Circulation pulse</span><h2>Keep an eye on due dates</h2></div><button className="text-button" onClick={() => onNavigate("loans")}>View all <ArrowRight size={14} /></button></div><div className="pulse-bar"><span style={{ width: `${Math.max(12, 100 - overdueLoans.length * 17)}%` }} /></div><div className="pulse-legend"><span><i className="legend-good" />On track <b>{activeLoans.length - overdueLoans.length}</b></span><span><i className="legend-warning" />Overdue <b>{overdueLoans.length}</b></span><span><i className="legend-muted" />Returned <b>{books.length - activeLoans.length}</b></span></div><div className="mini-loan-list">{activeLoans.slice(0, 3).map((loan) => <div className="mini-loan" key={loan.id}><span className="book-mini"><BookOpen size={15} /></span><div><b>{bookById(loan.bookId)?.title}</b><small>{studentById(loan.studentId)?.name} · due {formatDate(loan.dueDate)}</small></div><StatusPill status={fineFor(loan) > 0 ? "Overdue" : "On track"} /></div>)}</div></section><section className="panel activity-panel"><div className="panel-head"><div><span className="eyebrow">Quick actions</span><h2>At your desk</h2></div><span className="live-badge"><span />Live</span></div><div className="quick-actions"><button onClick={() => onNavigate("books")}><span className="action-icon action-blue"><BookOpen size={17} /></span><span><b>Browse catalog</b><small>Find any title quickly</small></span><ArrowRight size={15} /></button><button onClick={() => onNavigate("students")}><span className="action-icon action-teal"><UserRound size={17} /></span><span><b>Student directory</b><small>Manage borrower profiles</small></span><ArrowRight size={15} /></button><button onClick={() => onNavigate("reports")}><span className="action-icon action-amber"><BarChart3 size={17} /></span><span><b>Open reports</b><small>Export a circulation summary</small></span><ArrowRight size={15} /></button></div><div className="panel-callout"><Bell size={16} /><span><b>{reservations.filter((item) => item.status === "Pending").length} pending reservations</b> need a quick look.</span></div></section></div><section className="panel recent-panel"><div className="panel-head"><div><span className="eyebrow">Catalog snapshot</span><h2>Popular titles</h2></div><button className="text-button" onClick={() => onNavigate("books")}>Open catalog <ArrowRight size={14} /></button></div><div className="popular-grid">{books.slice(0, 4).map((book, index) => <div className="popular-card" key={book.id}><span className="rank">0{index + 1}</span><div className="book-cover"><BookOpen size={20} /><span>{book.category.split(" ")[0]}</span></div><div><b>{book.title}</b><small>{book.author}</small></div><StatusPill status={book.status} /></div>)}</div></section></>;
}

function BooksView({ role, books, allBooks, loans, onAdd, onEdit, onDelete, onReserve }: { role: Role; books: Book[]; allBooks: Book[]; loans: Loan[]; onAdd: () => void; onEdit: (book: Book) => void; onDelete: (book: Book) => void; onReserve: (book: Book) => void }) {
  const canManage = role !== "student";
  return <><PageHeading eyebrow="Collection management" title="Books catalog" description={`${allBooks.length} titles · Search, manage, and keep availability accurate.`} action={canManage ? <Button onClick={onAdd}><Plus size={16} />Add book</Button> : undefined} /><div className="table-toolbar"><span className="result-count">Showing <b>{books.length}</b> titles</span><div className="toolbar-filter"><Archive size={15} />All categories <ChevronDown size={14} /></div></div><section className="panel table-panel"><table><thead><tr><th>Book</th><th>Category</th><th>ISBN</th><th>Copies</th><th>Status</th><th /></tr></thead><tbody>{books.map((book) => <tr key={book.id}><td><div className="table-book"><span className="table-book-icon"><BookOpen size={16} /></span><span><b>{book.title}</b><small>{book.author} · {book.year}</small></span></div></td><td><span className="category-text">{book.category}</span></td><td><span className="mono-text">{book.isbn}</span></td><td><b>{book.copies}</b></td><td><StatusPill status={book.status} /></td><td><div className="row-actions">{role === "student" && book.status !== "Available" && <button className="mini-action" onClick={() => onReserve(book)}>Reserve</button>}{canManage && <><button className="icon-button small" onClick={() => onEdit(book)} aria-label="Edit"><Pencil size={15} /></button><button className="icon-button small danger-icon" onClick={() => onDelete(book)} aria-label="Delete"><Trash2 size={15} /></button></>}</div></td></tr>)}</tbody></table>{books.length === 0 && <EmptyState text="No books match your search." />}</section></>;
}

function StudentsView({ students, onAdd, onEdit, onDelete }: { students: Student[]; onAdd: () => void; onEdit: (student: Student) => void; onDelete: (student: Student) => void }) { return <><PageHeading eyebrow="People & profiles" title="Student directory" description={`${students.length} registered profiles · Keep borrower details current.`} action={<Button onClick={onAdd}><Plus size={16} />Add student</Button>} /><section className="panel table-panel"><table><thead><tr><th>Student</th><th>Student ID</th><th>Department</th><th>Contact</th><th>Account</th><th /></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td><div className="person-cell"><span className="avatar soft-avatar">{student.name.split(" ").map((name) => name[0]).join("").slice(0, 2)}</span><span><b>{student.name}</b><small>{student.email}</small></span></div></td><td><span className="mono-text">{student.studentId}</span></td><td>{student.department}</td><td><small>{student.phone}</small></td><td><StatusPill status={student.active ? "Active" : "Inactive"} /></td><td><div className="row-actions"><button className="icon-button small" onClick={() => onEdit(student)}><Pencil size={15} /></button><button className="icon-button small danger-icon" onClick={() => onDelete(student)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table>{students.length === 0 && <EmptyState text="No students match your search." />}</section></>; }

function LoansView({ role, loans, books, students, onBorrow, onReturn, fineFor }: { role: Role; loans: Loan[]; books: Book[]; students: Student[]; onBorrow: () => void; onReturn: (loan: Loan) => void; fineFor: (loan: Loan) => number }) { const canBorrow = role !== "student"; return <><PageHeading eyebrow="Circulation desk" title="Borrowing & returns" description="Record every movement with a clear due date and automatic fine check." action={canBorrow ? <Button onClick={onBorrow}><Plus size={16} />Record borrowing</Button> : undefined} /><div className="loan-summary"><div><Clock3 size={16} /><span>Active loans <b>{loans.filter((loan) => !loan.returnDate).length}</b></span></div><div><CircleDollarSign size={16} /><span>Fines due <b>${loans.reduce((sum, loan) => sum + fineFor(loan), 0)}</b></span></div><div><Check size={16} /><span>Returned <b>{loans.filter((loan) => loan.returnDate).length}</b></span></div></div><section className="panel table-panel"><table><thead><tr><th>Book</th><th>Borrower</th><th>Borrowed</th><th>Due date</th><th>Fine</th><th>Status</th><th /></tr></thead><tbody>{loans.map((loan) => { const fine = fineFor(loan); return <tr key={loan.id}><td><div className="table-book"><span className="table-book-icon"><BookOpen size={16} /></span><span><b>{books.find((book) => book.id === loan.bookId)?.title}</b><small>Loan #{String(loan.id).padStart(4, "0")}</small></span></div></td><td>{students.find((student) => student.id === loan.studentId)?.name}</td><td>{formatDate(loan.borrowDate)}</td><td>{formatDate(loan.dueDate)}</td><td><b className={fine ? "fine-text" : "muted-text"}>{fine ? `$${fine}` : "—"}</b></td><td><StatusPill status={loan.returnDate ? "Returned" : fine ? "Overdue" : "On track"} /></td><td>{!loan.returnDate && role !== "student" && <Button size="sm" variant="outline" onClick={() => onReturn(loan)}>Return</Button>}</td></tr>; })}</tbody></table></section></>; }

function ReservationsView({ reservations, bookById, studentById, onUpdate }: { reservations: Reservation[]; bookById: (id: number) => Book | undefined; studentById: (id: number) => Student | undefined; onUpdate: (reservation: Reservation, status: Reservation["status"]) => void }) { return <><PageHeading eyebrow="Requests queue" title="Reservations" description="Keep requested titles moving from the queue to the shelf." /><section className="panel table-panel"><table><thead><tr><th>Book</th><th>Student</th><th>Requested</th><th>Status</th><th>Action</th></tr></thead><tbody>{reservations.map((reservation) => <tr key={reservation.id}><td><div className="table-book"><span className="table-book-icon"><BookMarked size={16} /></span><span><b>{bookById(reservation.bookId)?.title}</b><small>{bookById(reservation.bookId)?.author}</small></span></div></td><td>{studentById(reservation.studentId)?.name}</td><td>{formatDate(reservation.date)}</td><td><StatusPill status={reservation.status} /></td><td>{reservation.status === "Pending" && <div className="row-actions"><button className="mini-action" onClick={() => onUpdate(reservation, "Ready")}>Mark ready</button><button className="text-danger" onClick={() => onUpdate(reservation, "Cancelled")}>Cancel</button></div>}{reservation.status !== "Pending" && <span className="muted-text">Updated</span>}</td></tr>)}</tbody></table></section></>; }

function ReportsView({ books, students, loans, reservations, totalFines, overdueLoans, onExport }: { books: Book[]; students: Student[]; loans: Loan[]; reservations: Reservation[]; totalFines: number; overdueLoans: Loan[]; onExport: () => void }) { const categories = [...new Set(books.map((book) => book.category))]; return <><PageHeading eyebrow="Library intelligence" title="Reports" description="A concise snapshot for the librarian and administrator." action={<Button variant="outline" onClick={onExport}><ArrowDownToLine size={16} />Export CSV</Button>} /><div className="report-grid"><div className="report-card report-blue"><span className="report-icon"><BookOpen size={18} /></span><small>Catalog titles</small><strong>{books.length}</strong><span>{categories.length} categories represented</span></div><div className="report-card report-teal"><span className="report-icon"><Users size={18} /></span><small>Registered students</small><strong>{students.length}</strong><span>{students.filter((student) => student.active).length} active accounts</span></div><div className="report-card report-amber"><span className="report-icon"><Clock3 size={18} /></span><small>Overdue loans</small><strong>{overdueLoans.length}</strong><span>Needs follow-up today</span></div><div className="report-card report-rose"><span className="report-icon"><CircleDollarSign size={18} /></span><small>Total fines</small><strong>${totalFines}</strong><span>$5 per late day</span></div></div><div className="dashboard-grid report-lower"><section className="panel"><div className="panel-head"><div><span className="eyebrow">Circulation mix</span><h2>Current records</h2></div></div><div className="report-lines"><div><span>Active loans</span><b>{loans.filter((loan) => !loan.returnDate).length}</b></div><div><span>Completed returns</span><b>{loans.filter((loan) => loan.returnDate).length}</b></div><div><span>Pending reservations</span><b>{reservations.filter((item) => item.status === "Pending").length}</b></div><div><span>Available titles</span><b>{books.filter((book) => book.status === "Available").length}</b></div></div></section><section className="panel report-note"><FileText size={22} /><h2>Ready for submission</h2><p>Use the CSV export to show a clear report workflow during your practical exam.</p><button className="text-button" onClick={onExport}>Download the report <ArrowRight size={14} /></button></section></div></>; }

function SettingsView({ session }: { session: Session }) { return <><PageHeading eyebrow="System control" title="System settings" description="Small, explicit controls for this practical project demo." /><div className="settings-grid"><section className="panel settings-card"><span className="settings-icon"><ShieldCheck size={19} /></span><h2>Role-based access</h2><p>Each demo role sees only the workspace areas relevant to it. The current session is running as <b>{session.role}</b>.</p><div className="settings-row"><span>Session mode</span><StatusPill status="Demo" /></div><div className="settings-row"><span>Data storage</span><b>Browser localStorage</b></div></section><section className="panel settings-card"><span className="settings-icon teal"><Library size={19} /></span><h2>Library policy</h2><p>Borrowing periods and fines are kept simple for clear demonstration.</p><div className="settings-row"><span>Loan period</span><b>14 days</b></div><div className="settings-row"><span>Late fine</span><b>$5 / day</b></div></section></div></>; }

function BookForm({ draft, setDraft, onSave, onClose }: { draft: Partial<Book>; setDraft: (draft: Partial<Book>) => void; onSave: () => void; onClose: () => void }) { return <div className="form-stack"><div className="form-grid"><label>Title<input value={draft.title ?? ""} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Software Architecture" /></label><label>Author<input value={draft.author ?? ""} onChange={(event) => setDraft({ ...draft, author: event.target.value })} placeholder="Author name" /></label><label>Category<input value={draft.category ?? ""} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder="Computer Science" /></label><label>ISBN<input value={draft.isbn ?? ""} onChange={(event) => setDraft({ ...draft, isbn: event.target.value })} placeholder="978..." /></label><label>Year<input type="number" value={draft.year ?? 2026} onChange={(event) => setDraft({ ...draft, year: Number(event.target.value) })} /></label><label>Copies<input type="number" min="1" value={draft.copies ?? 1} onChange={(event) => setDraft({ ...draft, copies: Number(event.target.value) })} /></label></div><div className="modal-actions"><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={onSave}><Check size={16} />Save book</Button></div></div>; }
function StudentForm({ draft, setDraft, onSave, onClose }: { draft: Partial<Student>; setDraft: (draft: Partial<Student>) => void; onSave: () => void; onClose: () => void }) { return <div className="form-stack"><div className="form-grid"><label>Full name<input value={draft.name ?? ""} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Student name" /></label><label>Student ID<input value={draft.studentId ?? ""} onChange={(event) => setDraft({ ...draft, studentId: event.target.value })} placeholder="CS-2026-001" /></label><label>Department<input value={draft.department ?? ""} onChange={(event) => setDraft({ ...draft, department: event.target.value })} placeholder="Department" /></label><label>Email<input type="email" value={draft.email ?? ""} onChange={(event) => setDraft({ ...draft, email: event.target.value })} placeholder="name@college.edu" /></label><label>Phone<input value={draft.phone ?? ""} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="+20..." /></label></div><div className="modal-actions"><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={onSave}><Check size={16} />Save student</Button></div></div>; }
function EmptyState({ text }: { text: string }) { return <div className="empty-state"><Search size={20} /><span>{text}</span></div>; }
