const express = require('express');
const app = express();
const port = 3000;

//middleeware to parse JSON bodies
app.use(express.json());
// support URL-encoded form bodies (if sent from clients/tools)
app.use(express.urlencoded({ extended: true }));

// very permissive CORS for local testing and Thunder Client
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }
    next();
});

// simple request logger to help debug client requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});

// health check / root route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Book API is running',
        endpoints: [
            'GET    /books',
            'GET    /books/:id',
            'POST   /books',
            'PUT    /books/:id',
            'DELETE /books/:id'
        ]
    });
});

// In-memory array to store books
let books = [
    { id: 1, title: "The Greate Gatsby", author: "F. Scott Fitzgerald" },
    { id: 2, title: "To kill a Mockingbrid", author: "Harper Lee" },
    { id: 3, title: "1984", author: "George Orwell" }
];

//counter for genrating unique IDs
let nextId = 4;

//gets /books - return all books
app.get('/books', (req, res) => {
    try{
        res.status(200).json({
            success: true,
            count: books.length,
            data: books
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error retriving books'
        });
    }
});

// get /books/:id - return a specific book by ID
app.get('/books/:id', (req, res) => {
    try {
        const bookId = parseInt(req.params.id, 10);
        const book = books.find(b => b.id === bookId);

        if (!book) {
            return res.status(404).json({
            success: false,
            message: `Book With ID ${bookId} not found`
            });
        }

        res.status(200).json({
            success: true,
            data: book
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error retriving book',
            error: error.message
        });
    }
});

// post /books - add a new book
app.post('/books', (req, res) => {
    try {
        const { title, author } = req.body;

        // Validation
        if (!title || !author) {
            return res.status(400).json({
                success: false,
                message: 'Title and Author are required'
            });
        }

        //check if book already exists
        const existingBook = books.find(book =>
            book.title.toLowerCase() === title.toLowerCase() &&
            book.author.toLowerCase() === author.toLowerCase()
        );

        if (existingBook) {
            return res.status(409).json({
                success: false,
                message: 'Book with this title and author already exists'
            });
        }
        
        // Create new book
        const newBook = {
            id: nextId++,
            title: title.trim(),
            author: author.trim()
        };
    
        books.push(newBook);

        res.status(201).json({
            success: true,
            message: 'Book added successfully',
            data: newBook
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error creating book',
            error: error.message
        });
    }
});

// put /books/:id - update a book by ID
app.put('/books/:id', (req, res) => {
    try {
        const bookId = parseInt(req.params.id, 10);
        const { title, author } = req.body;

        //validation
        if (!title || !author) {
            return res.status(400).json({
                success: false,
                message: 'Title and Author are required fields'
            });
        }

        // find book index
        const bookIndex = books.findIndex(b => b.id === bookId);

        if (bookIndex === -1) {
            return res.status(404).json({
            success: false,
            message: `Book with ID ${bookId} not found`
            });
        }

        // check if another book with same title and author exists (excluding current book)
        const duplicateBook = books.find(book =>
            book.id !== bookId &&
            book.title.toLowerCase() === title.toLowerCase() &&
            book.author.toLowerCase() === author.toLowerCase()
        );

        if (duplicateBook) {
            return res.status(409).json({
                success: false,
                message: 'Another book with this title and author already exists'
            });
        }

        // update book
        books[bookIndex] = { 
            id: bookId, 
            title: title.trim(), 
            author: author.trim() 
        };

        res.status(200).json({
            success: true,
            message: 'Book updated successfully',
            data: books[bookIndex]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating book',
            error: error.message
        });
    }
});

// delete /books/:id - delete a book by ID
app.delete('/books/:id', (req, res) => {
    try {
        const bookId = parseInt(req.params.id, 10);
        const bookIndex = books.findIndex(b => b.id === bookId);

        if (bookIndex === -1) {
            return res.status(404).json({
            success: false,
            message: `Book with ID ${bookId} not found`
            });
        }

        const deletedBook = books.splice(bookIndex, 1)[0];

        res.status(200).json({
            success: true,
            message: 'Book deleted successfully',
            data: deletedBook
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error deleting book',
            error: error.message
        });
    }
});

// 404 handler for undefined routes (place after all other routes)
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`
    });
});

// JSON parse error and general error handling middleware
app.use((err, req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
        console.error('JSON parse error:', err.message);
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON payload',
            error: err.message
        });
    }
    console.error('Error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal Server Error',
        error: err && err.message ? err.message : 'Unknown error'
    });
});

// start the server
app.listen(port, () => {
    console.log(`Book API server is running at http://localhost:${port}`);
    console.log('Available endpoints:');
    console.log('GET    /books          - Get all books');
    console.log('GET    /books/:id      - Get a book by ID');
    console.log('POST   /books          - Create a new book');
    console.log('PUT    /books/:id      - Update a book by ID');
    console.log('DELETE /books/:id      - Delete a book by ID');
    console.log(`\n Sample books available: ${books.length}`);
});

module.exports = app; // for testing purposes