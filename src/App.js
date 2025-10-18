import React, { useState, useEffect } from "react";
import "./App.css";

/* Helper: settlement algorithm */
function computeSettlements(players, rupeePerChip) {
  const eps = 1e-6;
  const arr = players.map((p) => {
    const finalValue = (p.chips || 0) * rupeePerChip;
    const net = +(finalValue - (p.buy_in || 0));
    return { ...p, finalValue: +finalValue.toFixed(2), net: +net.toFixed(2) };
  });

  const totalNet = arr.reduce((s, p) => s + p.net, 0);
  const balanced = Math.abs(totalNet) < eps;

  const winners = arr.filter((p) => p.net > eps).map((p) => ({ ...p }));
  const losers = arr.filter((p) => p.net < -eps).map((p) => ({ ...p }));

  winners.sort((a, b) => b.net - a.net);
  losers.sort((a, b) => a.net - b.net);

  const settlements = [];
  let i = 0,
    j = 0;
  while (i < losers.length && j < winners.length) {
    const loser = losers[i];
    const winner = winners[j];
    const amount = Math.min(-loser.net, winner.net);
    settlements.push({
      from: loser.name,
      to: winner.name,
      amount: +amount.toFixed(2),
    });
    loser.net += amount;
    winner.net -= amount;
    if (Math.abs(loser.net) < eps) i++;
    if (Math.abs(winner.net) < eps) j++;
  }

  return {
    balanced,
    totalNet: +totalNet.toFixed(6),
    players: arr,
    settlements,
  };
}

export default function App() {
  const [numPlayers, setNumPlayers] = useState(5);
  const [rupeePerChip, setRupeePerChip] = useState(0.1);
  const [players, setPlayers] = useState(() => [
    { name: "A", buy_in: 200, chips: 2800 },
    { name: "B", buy_in: 100, chips: 700 },
    { name: "C", buy_in: 300, chips: 3100 },
    { name: "D", buy_in: 200, chips: 1600 },
    { name: "E", buy_in: 100, chips: 800 },
  ]);

  useEffect(() => {
    setPlayers((prev) => {
      const copy = prev.slice(0, numPlayers);
      while (copy.length < numPlayers) {
        copy.push({ name: `P${copy.length + 1}`, buy_in: 0, chips: 0 });
      }
      return copy;
    });
  }, [numPlayers]);

  useEffect(() => {
    const cached = localStorage.getItem("poker-settler-v1");
    if (cached) {
      try {
        const { players: savedPlayers, rupeePerChip: rpc } = JSON.parse(cached);
        if (Array.isArray(savedPlayers)) {
          setPlayers(savedPlayers);
          setNumPlayers(savedPlayers.length);
        }
        if (rpc) setRupeePerChip(rpc);
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "poker-settler-v1",
      JSON.stringify({ players, rupeePerChip })
    );
  }, [players, rupeePerChip]);

  const result = computeSettlements(players, rupeePerChip);

  const updatePlayer = (idx, field, value) => {
    setPlayers((prev) => {
      const copy = [...prev];
      copy[idx] = {
        ...copy[idx],
        [field]: field === "name" ? value : Number(value) || 0,
      };
      return copy;
    });
  };

  const resetPlayers = () => {
    setPlayers([]);
    setNumPlayers(2);
  };

  const sampleLoad = () => {
    setNumPlayers(5);
    setPlayers([
      { name: "A", buy_in: 200, chips: 2800 },
      { name: "B", buy_in: 100, chips: 700 },
      { name: "C", buy_in: 300, chips: 3100 },
      { name: "D", buy_in: 200, chips: 1600 },
      { name: "E", buy_in: 100, chips: 800 },
    ]);
    setRupeePerChip(0.1);
  };

  return (
    <div className="min-h-screen p-4 max-w-screen-md mx-auto bg-gray-100">
      <div className="bg-white rounded-2xl shadow p-6">
        <h1 className="text-2xl font-semibold mb-3 text-gray-900">
          Poker Settler
        </h1>
        <p className="text-sm text-gray-600 mb-4">
          Enter players, buy-ins, and chip counts.{" "}
          <strong>Rupee per chip</strong> = value of one chip in ₹.
        </p>

        <div className="flex gap-2 mb-4 items-center flex-wrap">
          <label className="text-sm text-gray-700">Players:</label>
          <input
            type="number"
            min={2}
            value={numPlayers}
            onChange={(e) =>
              setNumPlayers(Math.max(2, Number(e.target.value) || 2))
            }
            className="border rounded px-2 py-1 w-20 text-gray-800 bg-white placeholder-gray-400"
          />
          <label className="text-sm text-gray-700">₹ per chip:</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={rupeePerChip}
            onChange={(e) => setRupeePerChip(Number(e.target.value) || 0)}
            className="border rounded px-2 py-1 w-32 text-gray-800 bg-white placeholder-gray-400"
          />
          <button
            onClick={sampleLoad}
            className="ml-auto bg-indigo-600 text-white px-3 py-1 rounded"
          >
            Load sample
          </button>
        </div>

        <div className="space-y-3">
          {players.map((p, idx) => (
            <div key={idx} className="grid grid-cols-4 gap-2 items-center">
              <input
                value={p.name}
                onChange={(e) => updatePlayer(idx, "name", e.target.value)}
                className="border rounded px-2 py-1 text-gray-800 bg-white placeholder-gray-400"
              />
              <input
                type="number"
                value={p.buy_in}
                onChange={(e) => updatePlayer(idx, "buy_in", e.target.value)}
                className="border rounded px-2 py-1 text-gray-800 bg-white placeholder-gray-400"
                placeholder="buy-in ₹"
              />
              <input
                type="number"
                value={p.chips}
                onChange={(e) => updatePlayer(idx, "chips", e.target.value)}
                className="border rounded px-2 py-1 text-gray-800 bg-white placeholder-gray-400"
                placeholder="chips"
              />
              <div className="text-sm text-gray-600">
                Final ₹ {(p.chips * rupeePerChip).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => navigator.vibrate && navigator.vibrate(50)}
            className="px-3 py-1 border rounded text-gray-800"
          >
            Ping
          </button>
          <button
            onClick={resetPlayers}
            className="px-3 py-1 border rounded text-gray-800"
          >
            Reset
          </button>
        </div>

        <hr className="my-4" />

        <div>
          <h2 className="font-semibold text-gray-900">Final Results</h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {result.players.map((p, i) => (
              <div key={i} className="p-2 border rounded bg-gray-50">
                <div className="font-medium text-gray-800">{p.name}</div>
                <div className="text-sm text-gray-700">Buy-in: ₹{p.buy_in}</div>
                <div className="text-sm text-gray-700">
                  Final: ₹{p.finalValue}
                </div>
                <div
                  className={
                    p.net >= 0
                      ? "text-green-600 font-medium"
                      : "text-red-600 font-medium"
                  }
                >
                  {p.net >= 0 ? "Won" : "Lost"} ₹{Math.abs(p.net).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <h2 className="font-semibold text-gray-900">Settlements</h2>
          {!result.balanced && (
            <div className="text-sm text-yellow-700 mb-2">
              Totals don't balance: total net = ₹{result.totalNet}. Check chip
              counts or ₹ per chip.
            </div>
          )}

          {result.settlements.length === 0 ? (
            <div className="text-sm text-gray-500">No settlements needed.</div>
          ) : (
            <ul className="list-disc pl-5 mt-2">
              {result.settlements.map((s, i) => (
                <li key={i} className="text-gray-800">
                  {s.from} pays {s.to} ₹{s.amount.toFixed(2)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <footer className="text-center text-xs text-gray-400 mt-4">
        Saved in device storage — reload to continue.
      </footer>
    </div>
  );
}
