import express from "express";
import Database from "better-sqlite3";

const db = new Database("cinema.db");

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.send("workingggggg");
});

app.get("/movies", (req, res) => {
  const movies = db.prepare("SELECT * FROM movies").all();
  res.status(200).json(movies);
});

app.get("/tickets", (req, res) => {
  const tickets = db
    .prepare(
      `
    
    SELECT tickets.id, tickets.customer, movies.title
    FROM tickets
    JOIN movies ON tickets.movie_id = movies.id
    
    `,
    )
    .all();
  res.status(200).json(tickets);
});

const buyTicket = db.transaction((customer, id) => {
  const reduceSeatCountByOne = db.prepare(
    `UPDATE movies SET seats = seats - 1 WHERE id = ?`,
  );
  reduceSeatCountByOne.run(id);

  const createTicket = db.prepare(
    `INSERT INTO tickets (customer, movie_id) VALUES (?, ?)`,
  );

  const result = createTicket.run(customer, id);

  return result.lastInsertRowid;
});

app.post("/movies/:id/tickets", (req, res) => {
  const id = req.params.id;
  const { customer } = req.body;

  const movie = db.prepare(`SELECT seats FROM movies WHERE id = ?`).get(id);

  if (!movie) {
    return res.status(404).json({ errorMessage: "Кино олдсонгүй" });
  }

  if (movie.seats <= 0) {
    return res.status(400).json({ errorMessage: "суудал дууссан" });
  }

  if (!customer) {
    return res.status(405).json({ errorMessage: "нэр байхгүй" });
  }

  const lastId = buyTicket(customer, id);

  res.status(201).json({ ticketId: Number(lastId) });
});

app.listen(4000, () => {
  console.log("http://localhost:4000");
});
