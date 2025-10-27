import { Client } from 'pg';
import express from 'express'

const app = express();
const PORT = 3000;

app.use(express.json());
const pgClient = new Client("postgresql://postgres:mysecretpassword@localhost:5432/postgres");

async function connectTODB() {
    await pgClient.connect();
}

connectTODB();

app.post("/signup", async (req, res) => {

    const {username, email, password, city, country, pincode} = req.body;

    try{

        const insertQuerry = `INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id;`
        const addressesInsertQuerry = `INSERT INTO addresses(city, country, pincode, user_id) VALUES ($1, $2, $3, $4);`


        await pgClient.query("BEGIN;")          // Transactions starts

        const response = await pgClient.query(insertQuerry, [username, email, password]);
        const user_id = response.rows[0].id;
        const addressesInsertResponse = await pgClient.query(addressesInsertQuerry, [city, country, pincode, user_id])
    
        await pgClient.query("COMMIT;")         // Transactions Ends


        res.json({
            success: true,
            message: "you have signed up"
        })
    } catch(e){
        res.json({
            message: "error while signing up"
        })
    }
})


app.get("/metadata", async (req, res)=>{

    const id = req.query.id;
    const query = `
            SELECT u.id, u.username, u.email, a.city, a.country, a.pincode
            FROM users u
            JOIN addresses a ON u.id = a.user_id
            WHERE u.id = $1
        `;

    const response = await pgClient.query(query, [id])
    res.json({
        response: response.rows
    })
})



app.listen(PORT, ()=>{
    console.log("server is running in port:"+ PORT);
})



/* Schema - 
    
    CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

    CREATE TABLE addresses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    city VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL,
    street VARCHAR(255) NOT NULL,
    pincode VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

*/









/* 

Types of Joins:


1. INNER JOIN
Returns rows when there is at least one match in both tables. If there is no match, the rows are not returned. It's the most common type of join.
Use Case: Find All Users With Their Addresses. If a user hasn’t filled their address, that user shouldn’t be returned

---------------------
SELECT users.username, addresses.city, addresses.country, addresses.street, addresses.pincode
FROM users
INNER JOIN addresses ON users.id = addresses.user_id;
---------------------




2. LEFT JOIN
Returns all rows from the left table, and the matched rows from the right table.
Use case - To list all users from your database along with their address information (if they've provided it), you'd use a LEFT JOIN. Users without an address will still appear in your query result, but the address fields will be NULL for them.

------------------------
SELECT users.username, addresses.city, addresses.country, addresses.street, addresses.pincode
FROM users
LEFT JOIN addresses ON users.id = addresses.user_id;
------------------------



3. RIGHT JOIN
Returns all rows from the right table, and the matched rows from the left table.
Use case - Given the structure of the database, a RIGHT JOIN would be less common since the addresses table is unlikely to have entries not linked to a user due to the foreign key constraint. However, if you had a situation where you start with the addresses table and optionally include user information, this would be the theoretical use case.

-------------------------
SELECT users.username, addresses.city, addresses.country, addresses.street, addresses.pincode
FROM users
RIGHT JOIN addresses ON users.id = addresses.user_id;
---------------------------




4. FULL JOIN
Returns rows when there is a match in one of the tables. It effectively combines the results of both LEFT JOIN and RIGHT JOIN.
Use case - A FULL JOIN would combine all records from both users and addresses, showing the relationship where it exists. Given the constraints, this might not be as relevant because every address should be linked to a user, but if there were somehow orphaned records on either side, this query would reveal them.

----------------------------
SELECT users.username, addresses.city, addresses.country, addresses.street, addresses.pincode
FROM users
FULL JOIN addresses ON users.id = addresses.user_id;
-----------------------------



*/
