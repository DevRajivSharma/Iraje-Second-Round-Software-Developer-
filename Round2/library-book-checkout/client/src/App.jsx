import { useEffect, useMemo, useState } from "react";
import { BookOpen, Users, ArrowLeftRight, LayoutDashboard, Plus, RotateCcw, Search, Library, AlertCircle, CheckCircle2 } from "lucide-react";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const api = async (url, options) => {
  const response = await fetch(url, { ...options, headers: { "Content-Type": "application/json", ...(options?.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
};
const money = n => `₹${n}`;
const prettyDate = s => s ? new Date(`${s}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

function App() {
  const [page, setPage] = useState("dashboard");
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [memberLoans, setMemberLoans] = useState([]);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [checkout, setCheckout] = useState({ bookId: "", memberId: "", checkoutDate: today() });
  const [returnDates, setReturnDates] = useState({});

  const refresh = async () => {
    const [b, m, l] = await Promise.all([api("/api/books"), api("/api/members"), api("/api/loans")]);
    setBooks(b); setMembers(m); setLoans(l);
  };
  useEffect(() => { refresh().catch(e => setNotice({ type: "error", text: e.message })).finally(() => setLoading(false)); }, []);

useEffect(() => {
  if (!selectedMember) {
    setMemberLoans([]);
    return;
  }

  let cancelled = false;

  api(`/api/members/${selectedMember}/loans`)
    .then(data => {
      if (!cancelled) setMemberLoans(data);
    })
    .catch(e => {
      if (!cancelled) {
        setNotice({ type: "error", text: e.message });
      }
    });

  return () => {
    cancelled = true;
  };
}, [selectedMember, loans]);

  const notify = (type, text) => { setNotice({ type, text }); window.setTimeout(() => setNotice(null), 4500); };
  const addBook = async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try { await api("/api/books", { method: "POST", body: JSON.stringify({ title: f.get("title"), author: f.get("author"), totalCopies: Number(f.get("copies")) }) }); form.reset(); await refresh(); notify("success", "Book added."); }
    catch (err) { notify("error", err.message); }
  };
  const addMember = async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try { await api("/api/members", { method: "POST", body: JSON.stringify({ name: f.get("name"), email: f.get("email") }) }); form.reset(); await refresh(); notify("success", "Member added."); }
    catch (err) { notify("error", err.message); }
  };
  const doCheckout = async e => {
    e.preventDefault();
    try {
      await api("/api/loans", { method: "POST", body: JSON.stringify(checkout) });
      setCheckout({ bookId: "", memberId: "", checkoutDate: today() });
      await refresh(); notify("success", "Book checked out successfully.");
    } catch (err) { notify("error", err.message); }
  };
const doReturn = async loan => {
  try {
    const result = await api(`/api/loans/${loan._id}/return`, {
      method: "POST",
      body: JSON.stringify({
        returnDate: returnDates[loan._id] || today()
      })
    });

    setReturnDates(prev => {
      const updated = { ...prev };
      delete updated[loan._id];
      return updated;
    });

    await refresh();
    notify("success", result.message);
  } catch (err) {
    notify("error", err.message);
  }
};

  const filteredBooks = useMemo(() => books.filter(b => `${b.title} ${b.author}`.toLowerCase().includes(search.toLowerCase())), [books, search]);
  const activePage = page === "dashboard" ? "Overview" : page === "books" ? "Books" : page === "members" ? "Members" : page === "checkout" ? "Checkout & returns" : "Member loans";

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Library size={22}/></div><div><strong>Library Desk</strong><small>MANAGEMENT PORTAL</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        {[["dashboard","Overview",LayoutDashboard],["books","Books",BookOpen],["members","Members",Users],["checkout","Checkout & returns",ArrowLeftRight],["member-loans","Member loans",Users]].map(([id,label,Icon]) =>
          <button key={id} className={`nav-item ${page===id?"active":""}`} onClick={()=>setPage(id)}><Icon size={18}/><span>{label}</span></button>)}
      </nav>
      <div className="sidebar-bottom"><div className="avatar">LD</div><div><strong>Library admin</strong><small>Demo workspace</small></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><div className="mobile-brand"><Library size={20}/> Library Desk</div><div className="crumb">Workspace <span>/</span> <strong>{activePage}</strong></div><div className="top-right">
  <span className="status-dot"></span> In-memory storage
</div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow">LIBRARY MANAGEMENT</div><h1>{activePage}</h1><p>Manage your library collection, members and book circulation.</p></div>
          {page==="books" && <button className="primary" onClick={()=>document.getElementById("add-book")?.scrollIntoView({behavior:"smooth"})}><Plus size={17}/> Add book</button>}
          {page==="members" && <button className="primary" onClick={()=>document.getElementById("add-member")?.scrollIntoView({behavior:"smooth"})}><Plus size={17}/> Add member</button>}
        </div>

        {notice && <div className={`notice ${notice.type}`}><span>{notice.type==="success"?<CheckCircle2 size={18}/>:<AlertCircle size={18}/>}</span>{notice.text}<button onClick={()=>setNotice(null)}>×</button></div>}
        {loading ? <div className="loading">Loading library data…</div> : <>
          {page==="dashboard" && <Dashboard books={books} members={members} loans={loans} setPage={setPage}/>}
          {page==="books" && <section className="panel">
            <div className="panel-head"><div><h2>Book collection</h2><p>{books.length} titles in your library</p></div><div className="search"><Search size={16}/><input placeholder="Search books..." value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
            <BookTable books={filteredBooks}/>
            <form id="add-book" className="inline-form" onSubmit={addBook}><h3><Plus size={17}/> Add a new book</h3><div className="form-grid"><Field label="Book title"><input name="title" placeholder="e.g. The Alchemist" required/></Field><Field label="Author"><input name="author" placeholder="e.g. Paulo Coelho" required/></Field><Field label="Total copies"><input name="copies" type="number" min="1" defaultValue="1" required/></Field><button className="primary submit-btn">Save book</button></div></form>
          </section>}
          {page==="members" && <section className="panel"><div className="panel-head"><div><h2>Library members</h2><p>Registered readers and their active loans</p></div></div>
            {members.length ? <div className="table-wrap"><table><thead><tr><th>MEMBER</th><th>EMAIL</th><th>BOOKS BORROWED</th></tr></thead><tbody>{members.map(m=><tr key={m._id}><td><div className="person"><span className="person-avatar">{m.name.slice(0,1).toUpperCase()}</span><strong>{m.name}</strong></div></td><td>{m.email}</td><td><span className={`count-pill ${m.activeLoanCount>=3?"full":""}`}>{m.activeLoanCount} / 3 books</span></td></tr>)}</tbody></table></div>:<Empty title="No members yet" text="Add your first member below."/>}
            <form id="add-member" className="inline-form" onSubmit={addMember}><h3><Plus size={17}/> Add a new member</h3><div className="form-grid two"><Field label="Full name"><input name="name" placeholder="e.g. Aditi Sharma" required/></Field><Field label="Email address"><input name="email" type="email" placeholder="name@example.com" required/></Field><button className="primary submit-btn">Save member</button></div></form>
          </section>}
          {page==="checkout" && <div className="two-col">
            <section className="panel"><div className="panel-head"><div><h2>Check out a book</h2><p>Assign an available copy to a member</p></div></div>
              <form className="stack-form" onSubmit={doCheckout}><Field label="Select book"><select required value={checkout.bookId} onChange={e=>setCheckout({...checkout,bookId:e.target.value})}><option value="">Choose a book</option>{books.map(b=><option key={b._id} value={b._id} disabled={b.availableCopies===0}>{b.title} — {b.availableCopies} available</option>)}</select></Field><Field label="Select member"><select required value={checkout.memberId} onChange={e=>setCheckout({...checkout,memberId:e.target.value})}><option value="">Choose a member</option>{members.map(m=><option key={m._id} value={m._id}>{m.name} ({m.activeLoanCount}/3 books)</option>)}</select></Field><Field label="Checkout date"><input type="date" required value={checkout.checkoutDate} onChange={e=>setCheckout({...checkout,checkoutDate:e.target.value})}/></Field><div className="info-note"><AlertCircle size={17}/> Due date is automatically set to 14 days after checkout.</div><button className="primary full-btn" disabled={!books.length||!members.length}>Confirm checkout <ArrowLeftRight size={17}/></button></form>
            </section>
            <section className="panel"><div className="panel-head"><div><h2>Checkout rules</h2><p>Rules applied automatically by the server</p></div></div><div className="rules-list"><Rule n="01" title="Maximum 3 books" text="Each member can have up to three active loans."/><Rule n="02" title="Available copies only" text="A checkout is blocked when all copies are borrowed."/><Rule n="03" title="One copy per title" text="A member cannot borrow the same title twice at once."/><Rule n="04" title="14-day loan period" text="Late returns cost ₹5 for every day after the due date."/></div></section>
          </div>}
          {page==="checkout" && <section className="panel loans-panel"><div className="panel-head"><div><h2>Currently checked out</h2><p>Return books and calculate any late fine</p></div><span className="count-pill">{loans.length} active loans</span></div>
            {loans.length ? <div className="table-wrap"><table><thead><tr><th>BOOK & MEMBER</th><th>CHECKED OUT</th><th>DUE DATE</th><th>RETURN DATE</th><th></th></tr></thead><tbody>{loans.map(l=><tr key={l._id}><td><strong>{l.book?.title}</strong><div className="sub-cell">{l.member?.name}</div></td><td>{prettyDate(l.checkoutDate)}</td><td><span className={l.dueDate<today()?"late":""}>{prettyDate(l.dueDate)}</span></td><td><input className="date-small" type="date" min={l.checkoutDate} value={returnDates[l._id]||today()} onChange={e=>setReturnDates({...returnDates,[l._id]:e.target.value})}/></td><td><button className="return-btn" onClick={()=>doReturn(l)}><RotateCcw size={15}/> Return</button></td></tr>)}</tbody></table></div>:<Empty title="No active checkouts" text="Checked-out books will appear here."/>}
          </section>}
          {page==="member-loans" && <section className="panel"><div className="panel-head"><div><h2>Borrowed books by member</h2><p>View each reader's current books and due dates</p></div></div><div className="member-picker"><label>Select member</label><select value={selectedMember} onChange={e=>setSelectedMember(e.target.value)}><option value="">Choose a member</option>{members.map(m=><option key={m._id} value={m._id}>{m.name} — {m.email}</option>)}</select></div>
            {!selectedMember ? <Empty title="Select a member" text="Choose a member to see their active loans."/> : memberLoans.length ? <div className="borrowed-list">{memberLoans.map(l=><div className="borrowed-item" key={l._id}><div className="book-icon"><BookOpen size={20}/></div><div className="borrowed-info"><strong>{l.book?.title}</strong><span>{l.book?.author}</span></div><div className="due-info"><small>DUE DATE</small><strong className={l.dueDate<today()?"late":""}>{prettyDate(l.dueDate)}</strong></div><span className={`due-tag ${l.dueDate<today()?"overdue":"on-time"}`}>{l.dueDate<today()?"Overdue":"On time"}</span></div>)}</div> : <Empty title="No books borrowed" text="This member has no active checkouts."/>}
          </section>}
        </>}
        <footer>Library Desk <span>•</span> React + Express demo project</footer>
      </div>
    </main>
  </div>;
}

function Dashboard({books,members,loans,setPage}) {
  const totalCopies=books.reduce((s,b)=>s+b.totalCopies,0), available=books.reduce((s,b)=>s+b.availableCopies,0), overdue=loans.filter(l=>l.dueDate<today()).length;
  return <>
    <div className="stats-grid"><Stat icon={BookOpen} label="BOOK TITLES" value={books.length} note={`${totalCopies} total copies`}/><Stat icon={Users} label="MEMBERS" value={members.length} note="Registered readers"/><Stat icon={ArrowLeftRight} label="ACTIVE LOANS" value={loans.length} note={`${available} copies available`}/><Stat icon={AlertCircle} label="OVERDUE BOOKS" value={overdue} note="Need to be returned" warn={overdue>0}/></div>
    <div className="dashboard-grid"><section className="panel"><div className="panel-head"><div><h2>Recent checkouts</h2><p>Books currently with members</p></div><button className="text-btn" onClick={()=>setPage("checkout")}>View all →</button></div>
      {loans.length ? <div className="recent-list">{loans.slice(0,5).map(l=><div className="recent-row" key={l._id}><div className="book-icon"><BookOpen size={19}/></div><div className="recent-info"><strong>{l.book?.title}</strong><span>{l.member?.name}</span></div><div className="recent-due"><small>DUE</small><strong className={l.dueDate<today()?"late":""}>{prettyDate(l.dueDate)}</strong></div></div>)}</div>:<Empty title="No checkouts yet" text="Start by checking out a book to a member."/>}
    </section><section className="panel"><div className="panel-head"><div><h2>Quick actions</h2><p>Common library tasks</p></div></div><div className="quick-actions"><button onClick={()=>setPage("books")}><span className="quick-icon"><BookOpen size={19}/></span><span><strong>Manage books</strong><small>Add titles and update your collection</small></span><b>→</b></button><button onClick={()=>setPage("members")}><span className="quick-icon purple"><Users size={19}/></span><span><strong>Manage members</strong><small>Register and view library members</small></span><b>→</b></button><button onClick={()=>setPage("checkout")}><span className="quick-icon green"><ArrowLeftRight size={19}/></span><span><strong>Checkout / return</strong><small>Manage borrowing and returns</small></span><b>→</b></button></div></section></div>
    <section className="panel inventory"><div className="panel-head"><div><h2>Collection availability</h2><p>Available copies across your library</p></div><button className="text-btn" onClick={()=>setPage("books")}>All books →</button></div><BookTable books={books.slice(0,5)}/></section>
  </>;
}
function BookTable({books}) { return books.length ? <div className="table-wrap"><table><thead><tr><th>BOOK TITLE</th><th>AUTHOR</th><th>TOTAL COPIES</th><th>AVAILABILITY</th></tr></thead><tbody>{books.map(b=><tr key={b._id}><td><div className="book-title"><span className="mini-book"><BookOpen size={16}/></span><strong>{b.title}</strong></div></td><td>{b.author}</td><td>{b.totalCopies}</td><td><div className="availability"><strong>{b.availableCopies} of {b.totalCopies} available</strong><div className="bar"><span style={{width:`${b.totalCopies?b.availableCopies/b.totalCopies*100:0}%`}}/></div></div></td></tr>)}</tbody></table></div>:<Empty title="No books in the collection" text="Add your first book to get started."/>; }
function Stat({icon:Icon,label,value,note,warn}) { return <div className="stat-card"><div className={`stat-icon ${warn?"warning":""}`}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>; }
function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }
function Rule({n,title,text}) { return <div className="rule"><span>{n}</span><div><strong>{title}</strong><p>{text}</p></div></div>; }
function Empty({title,text}) { return <div className="empty"><div className="empty-icon"><BookOpen size={22}/></div><strong>{title}</strong><p>{text}</p></div>; }

export default App;
