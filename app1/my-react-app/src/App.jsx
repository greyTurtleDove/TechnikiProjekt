import { useState } from "react";



function App() {
    const [board, setBoard] = useState(Array(9).fill(null));
    const [isXNext, setIsXNext] = useState(true);

    const winner = calculateWinner(board);


    const [open, setOpen] = useState(false);
    const [username, setUsername] = useState("");
    const [loggedUsername, setLoggedUsername] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");

    const [stats, setStats] = useState({});

    const loadResults = async () => {
        const res = await fetch("https://technikiprojekt-1.onrender.com/results", {
            headers: {
                Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
        });

        const data = await res.json();

        const mapped = {};
        data.forEach((row) => {
            mapped[row.winner] = Number(row.count);
        });

        setStats(mapped);
    };

    function getUserRole() {
        const token = localStorage.getItem("token");
        if (!token) return "none";
        return JSON.parse(atob(token.split(".")[1])).role;
    }

    const clearFields = () => {
        setUsername("");
        setPassword("");
    };

    const handleSubmit = async (type) => {
        try {
            const res = await fetch(`https://technikiprojekt-1.onrender.com/${type}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });
            const data = await res.json();
            if (data.error) {
                setMessage(data.error);
            } else {
                setMessage(`${type} successful!`);
                setLoggedUsername(username);
                localStorage.setItem("token", data.token || "");
                clearFields();
            }
        } catch (err) {
            setMessage("Server error");
        }
    };

    const handleDelete = async () => {
        const res = await fetch("https://technikiprojekt-1.onrender.com/games-delete", {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
        });
    };

    const handleLogout = () => {
        localStorage.setItem("token", "");
        setLoggedUsername("");
        clearFields();
    };


    function handleClick(index) {
        if (board[index] || winner) return;
        const newBoard = board.slice();
        newBoard[index] = isXNext ? "X" : "O";
        setBoard(newBoard);
        setIsXNext(!isXNext);
    }

    function resetGame() {
        setBoard(Array(9).fill(null));
        setIsXNext(true);
    }

    function calculateWinner(board) {
        const lines = [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
            [0, 3, 6],
            [1, 4, 7],
            [2, 5, 8],
            [0, 4, 8],
            [2, 4, 6],
        ];


        for (let [a, b, c] of lines) {
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                fetch("https://technikiprojekt-1.onrender.com/games", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}`, },
                    body: JSON.stringify({ winner: board[a]}),
                }).then(res => res.json()).then(console.log);
                return board[a];
            }
        }

        if (board.every((cell) => cell !== null)) {
            fetch("https://technikiprojekt-1.onrender.com/games", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
                body: JSON.stringify({ winner: "D" }),
            }).then((res) => res.json()).then(console.log);

            return "D";
        }
        return null;
    }


    return (
        <>
            <div className="absolute inset-0 flex flex-col items-center justify-center" >
                <link href=
                          "https://unpkg.com/tailwindcss@2.2.19/dist/tailwind.min.css"
                      rel="stylesheet"/>

                <div className="grid grid-cols-3 gap-2">
                    {board.map((value, index) => (
                        <button
                            key={index}
                            onClick={() => handleClick(index)}
                            style={{
                                width: 80,
                                height: 80,
                                fontSize: 32,
                                color: "black",
                                border: "2px solid black",
                            }}
                        >
                            {value}
                        </button>
                    ))}
                </div>
                <div className="text-center">

                    <button
                        onClick={resetGame}
                        className="mt-4 px-4 py-2 bg-gray-600 text-white rounded-xl shadow hover:bg-gray-700"
                    >
                        Reset Game
                    </button>
                    <div>
                        {winner
                            ? `Winner: ${winner}`
                            : board.every(Boolean)
                                ? "It's a draw!"
                                : `Next player: ${isXNext ? "X" : "O"}`}
                        <br></br>

                        <button className="mt-4 px-4 py-2 bg-gray-600 text-white rounded-xl shadow hover:bg-gray-700" onClick={loadResults}>Load results</button>

                        <p>X wins: {stats.X ?? 0}</p>
                        <p>O wins: {stats.O ?? 0}</p>
                        <p>Draws: {stats.D ?? 0}</p>
                    </div>
                </div>

            </div>
            <button
                className="fixed top-4 right-4 bg-gray-600 text-white px-4 py-2 rounded shadow hover:bg-gray-700 z-50"
                onClick={() => setOpen(!open)}
            >
                {loggedUsername != "" ? loggedUsername + "(" + getUserRole() + ")" : "Niezalogowany"}
            </button>

            {open &&
                <div
                    className={`fixed top-16 right-4 bg-white border shadow-lg rounded p-4 w-64 transition-transform duration-300 z-40 ${
                        open ? "translate-x-0" : "translate-x-full"
                    }`}
                >
                    <h2 className="text-lg font-bold mb-2">Login / Register</h2>
                    <input
                        type="text"
                        id="username"
                        placeholder="Username"
                        className="w-full border rounded px-2 py-1 mb-2"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                    <input
                        type="password"
                        id="password"
                        placeholder="Password"
                        className="w-full border rounded px-2 py-1 mb-2"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    {loggedUsername == "" ?
                        <div className="flex justify-between">
                            <button
                                className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600"
                                onClick={() => handleSubmit("register")}
                            >
                                Register
                            </button>
                            <button
                                className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600"
                                onClick={() => handleSubmit("login")}
                            >
                                Login
                            </button>
                        </div>
                        :
                        <div className="flex justify-center">
                            <button
                                className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600"
                                onClick={() => handleLogout()}
                            >
                                Logout
                            </button>
                        </div>
                    }
                    {message && <p className="mt-2 text-sm text-red-500">{message}</p>}
                </div>
            }

            {getUserRole() === "admin" && (
                <button className="fixed top-4 right-40 bg-gray-600 text-white px-4 py-2 rounded shadow hover:bg-gray-700 z-50" onClick={() => handleDelete()}>Wyczyść wyniki</button>
            )}
        </>
    );
}


export default App;