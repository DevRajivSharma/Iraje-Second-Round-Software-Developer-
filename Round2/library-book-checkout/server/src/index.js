
import express from "express";
import cors from "cors";
import { randomUUID } from "node:crypto";

import {
  addDays,
  calculateFine,
  isDateOnly,
  today
} from "./utils/dates.js";

const app = express();

app.use(cors());
app.use(express.json());

// ==================================
// IN-MEMORY DATA STORAGE
// ==================================

const books = [];
const members = [];
const loans = [];

// Generate unique IDs
const generateId = () => randomUUID();

// Get active loans
const activeLoans = () =>
  loans.filter(loan => loan.returnDate === null);

// Find book
const findBook = (id) =>
  books.find(book => book._id === id);

// Find member
const findMember = (id) =>
  members.find(member => member._id === id);

// Add availability information
function bookWithAvailability(book) {
  const borrowedCopies = activeLoans().filter(
    loan => loan.book === book._id
  ).length;

  return {
    ...book,
    borrowedCopies,
    availableCopies: Math.max(
      0,
      book.totalCopies - borrowedCopies
    )
  };
}

// Populate loan details
function populateLoan(loan) {
  const book = findBook(loan.book);
  const member = findMember(loan.member);

  return {
    ...loan,
    book: book
      ? {
          _id: book._id,
          title: book.title,
          author: book.author
        }
      : null,
    member: member
      ? {
          _id: member._id,
          name: member.name,
          email: member.email
        }
      : null
  };
}

// ==================================
// HEALTH CHECK
// ==================================

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    storage: "JavaScript arrays"
  });
});

// ==================================
// BOOK APIs
// ==================================

// Get all books
app.get("/api/books", (req, res) => {
  const result = books
    .map(bookWithAvailability)
    .sort((a, b) => a.title.localeCompare(b.title));

  res.json(result);
});

// Add a book
app.post("/api/books", (req, res) => {
  const { title, author, totalCopies } = req.body;

  if (
    !title?.trim() ||
    !author?.trim() ||
    !Number.isInteger(Number(totalCopies)) ||
    Number(totalCopies) < 1
  ) {
    return res.status(400).json({
      message: "Enter valid book details."
    });
  }

  const book = {
    _id: generateId(),
    title: title.trim(),
    author: author.trim(),
    totalCopies: Number(totalCopies)
  };

  books.push(book);

  res.status(201).json(bookWithAvailability(book));
});

// ==================================
// MEMBER APIs
// ==================================

// Get all members
app.get("/api/members", (req, res) => {
  const result = members.map(member => {
    const count = activeLoans().filter(
      loan => loan.member === member._id
    ).length;

    return {
      ...member,
      activeLoanCount: count
    };
  });

  res.json(result);
});

// Add member
app.post("/api/members", (req, res) => {
  const { name, email } = req.body;

  if (
    !name?.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "")
  ) {
    return res.status(400).json({
      message: "Enter a valid name and email."
    });
  }

  const existingMember = members.find(
    member =>
      member.email.toLowerCase() ===
      email.trim().toLowerCase()
  );

  if (existingMember) {
    return res.status(409).json({
      message: "Member email already exists."
    });
  }

  const member = {
    _id: generateId(),
    name: name.trim(),
    email: email.trim().toLowerCase()
  };

  members.push(member);

  res.status(201).json({
    ...member,
    activeLoanCount: 0
  });
});

// ==================================
// LOAN APIs
// ==================================

// Get all active loans
app.get("/api/loans", (req, res) => {
  const result = activeLoans()
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map(populateLoan);

  res.json(result);
});

// Checkout a book
app.post("/api/loans", (req, res) => {
  const { bookId, memberId } = req.body;

  const checkoutDate = req.body.checkoutDate || today();

  if (!isDateOnly(checkoutDate)) {
    return res.status(400).json({
      message: "Invalid checkout date."
    });
  }

  const book = findBook(bookId);
  const member = findMember(memberId);

  if (!book) {
    return res.status(404).json({
      message: "Book not found."
    });
  }

  if (!member) {
    return res.status(404).json({
      message: "Member not found."
    });
  }

  const memberLoans = activeLoans().filter(
    loan => loan.member === memberId
  );

  // Rule 1: Maximum 3 books
  if (memberLoans.length >= 3) {
    return res.status(400).json({
      message: "Member already has 3 books"
    });
  }

  // Rule 2: Same book cannot be borrowed twice
  const alreadyBorrowed = memberLoans.some(
    loan => loan.book === bookId
  );

  if (alreadyBorrowed) {
    return res.status(400).json({
      message: "Member already has this book checked out."
    });
  }

  // Rule 3: Copies must be available
  const borrowedCopies = activeLoans().filter(
    loan => loan.book === bookId
  ).length;

  if (borrowedCopies >= book.totalCopies) {
    return res.status(400).json({
      message: "No copies available for this book."
    });
  }

  // Due date = checkout date + 14 days
  const dueDate = addDays(checkoutDate, 14);

  const loan = {
    _id: generateId(),
    book: bookId,
    member: memberId,
    checkoutDate,
    dueDate,
    returnDate: null,
    fine: 0
  };

  loans.push(loan);

  res.status(201).json(populateLoan(loan));
});

// Return a book
app.post("/api/loans/:id/return", (req, res) => {
  const returnDate = req.body.returnDate || today();

  if (!isDateOnly(returnDate)) {
    return res.status(400).json({
      message: "Invalid return date."
    });
  }

  const loan = loans.find(
    item => item._id === req.params.id
  );

  if (!loan) {
    return res.status(404).json({
      message: "Loan not found."
    });
  }

  if (loan.returnDate !== null) {
    return res.status(400).json({
      message: "Book already returned."
    });
  }

  if (returnDate < loan.checkoutDate) {
    return res.status(400).json({
      message: "Return date cannot be before checkout date."
    });
  }

  // Calculate fine
  loan.returnDate = returnDate;

  loan.fine = calculateFine(
    loan.dueDate,
    returnDate
  );

  const message = loan.fine > 0
    ? `Fine: ₹${loan.fine}`
    : "Returned on time. No fine.";

  res.json({
    loan: populateLoan(loan),
    fine: loan.fine,
    message
  });
});

// Get a member's current borrowed books
app.get("/api/members/:id/loans", (req, res) => {
  const member = findMember(req.params.id);

  if (!member) {
    return res.status(404).json({
      message: "Member not found."
    });
  }

  const result = activeLoans()
    .filter(loan => loan.member === member._id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map(populateLoan);

  res.json(result);
});

// ==================================
// SERVER
// ==================================

const PORT = 5000;

app.listen(PORT, () => {
  console.log(
    `Server running at http://localhost:${PORT}`
  );
  console.log("Using JavaScript arrays for storage.");
});
