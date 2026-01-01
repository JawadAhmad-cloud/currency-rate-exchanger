import axios from "axios";
import { useEffect, useState, useCallback } from "react";

const App = () => {
  // --- STATE MANAGEMENT ---
  // useState hooks store data that, when changed, causes the app to re-render (update the UI)
  const [formCurrency, setformCurrency] = useState("PKR"); // The "From" currency code
  const [targetCurrency, settargetCurrency] = useState("USD"); // The "To" currency code
  const [amount, setamount] = useState(100); // The number the user types in
  const [convertedAmount, setconvertedAmount] = useState(0); // The final calculated result
  const [currency, setCurrency] = useState({}); // Stores the list of all available currency names
  const [loading, setLoading] = useState(false); // Used to show a "loading" effect during API calls
  const [isSwapping, setIsSwapping] = useState(false); // Controls the CSS animation for the swap button

  // --- API CONFIGURATION ---
  // These headers identify us to RapidAPI so they allow our request through
  const headers = {
    "x-rapidapi-key": "bbc0bb0274msh853de3428d56610p17b1ccjsn8c269ef312e6",
    "x-rapidapi-host": "currency-conversion-and-exchange-rates.p.rapidapi.com",
  };

  // --- 1. GET CURRENCY NAMES (RUNS ONCE) ---
  // useEffect with an empty array [] runs only when the component first "mounts" (loads)
  useEffect(() => {
    const fetchSymbols = async () => {
      try {
        const res = await axios.get(
          "https://currency-conversion-and-exchange-rates.p.rapidapi.com/symbols",
          { headers }
        );
        // We save the symbols (like {USD: "United States Dollar"}) into our state
        setCurrency(res.data.symbols);
      } catch (err) {
        console.error("Symbols Error:", err);
      }
    };
    fetchSymbols();
  }, []);

  // --- 2. THE CONVERSION LOGIC ---
  // useCallback memoizes this function so it doesn't get re-created every single time the app renders.
  // This helps with performance when used inside another useEffect.
  const performConversion = useCallback(async (amt, from, to) => {
    // Basic check: if currencies are the same, don't call the API; just set the amount as is
    if (!from || !to || from === to) {
      setconvertedAmount(amt);
      return;
    }

    setLoading(true); // Turn on the loading state (fades out the numbers)
    try {
      // We fetch the "latest" exchange rate for our base currency
      const res = await axios.get(
        "https://currency-conversion-and-exchange-rates.p.rapidapi.com/latest",
        {
          params: { base: from, symbols: to }, // Sending "from" as base and "to" as symbol
          headers,
        }
      );

      // res.data.rates[to] gets the specific rate for the target currency (e.g., 0.0035 for PKR to USD)
      const rate = res.data.rates[to];

      // LOGIC FIX: We manually multiply the user's amount by the rate retrieved
      const total = amt * rate;
      setconvertedAmount(total); // Save the result to state
    } catch (err) {
      console.error("Conversion Error:", err);
    } finally {
      setLoading(false); // Turn off loading regardless of success or failure
    }
  }, []);

  // --- 3. THE DEBOUNCE EFFECT ---
  /* A "Debounce" prevents the API from being called every time you type a single letter.
     If you type "1000", without this, it would call the API for "1", then "10", "100", and "1000".
     This timer waits 500ms. If you type again before 500ms, the previous timer is cancelled.
  */
  useEffect(() => {
    const timer = setTimeout(() => {
      if (amount > 0) {
        performConversion(amount, formCurrency, targetCurrency);
      }
    }, 500); // Wait 500ms after the user stops typing

    return () => clearTimeout(timer); // Cleanup function: cancels the timer if the user types again
  }, [amount, formCurrency, targetCurrency, performConversion]);

  // --- 4. THE SWAP FUNCTION ---
  const handleSwap = () => {
    setIsSwapping(true); // Triggers the CSS "rotate-180" class

    // Swap the values in state
    const oldFrom = formCurrency;
    setformCurrency(targetCurrency);
    settargetCurrency(oldFrom);

    // Turn off the animation state after 500ms (matching the CSS duration)
    setTimeout(() => setIsSwapping(false), 500);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-slate-200 font-sans">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2rem] p-6 shadow-2xl">
        <h1 className="text-center font-black text-2xl mb-8 tracking-tighter italic">
          QUICK<span className="text-blue-500 underline">CHANGE</span>
        </h1>

        <div className="space-y-3">
          {/* FROM BOX */}
          <div className="bg-slate-800 rounded-2xl p-4 border border-transparent focus-within:border-blue-500 transition-all">
            <p className="text-[10px] uppercase font-bold text-slate-500 mb-1">
              Send
            </p>
            <div className="flex items-center justify-between">
              <input
                type="number"
                value={amount}
                onChange={(e) => setamount(e.target.value)} // Updates amount state as you type
                className="bg-transparent text-2xl font-bold outline-none w-1/2"
              />
              <select
                value={formCurrency}
                onChange={(e) => setformCurrency(e.target.value)} // Updates currency selection
                className="bg-slate-700 text-sm p-2 rounded-lg outline-none font-bold"
              >
                {/* Object.keys turns our {USD: "Dollar"} object into an array ["USD"] so we can .map it */}
                {Object.keys(currency).map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SWAP BUTTON (The bridge between inputs) */}
          <div className="flex justify-center -my-5 relative z-10">
            <button
              onClick={handleSwap}
              className={`bg-blue-600 p-3 rounded-full border-4 border-slate-900 transition-all duration-500 ${
                isSwapping ? "rotate-180" : ""
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              >
                <path d="M7 16V4M7 4L3 8M7 4L11 8M17 8V20M17 20L21 16M17 20L13 16" />
              </svg>
            </button>
          </div>

          {/* TO BOX */}
          <div className="bg-slate-800 rounded-2xl p-4 border border-transparent">
            <p className="text-[10px] uppercase font-bold text-slate-500 mb-1">
              Receive
            </p>
            <div className="flex items-center justify-between">
              {/* If loading is true, we lower opacity to show the user "thinking" is happening */}
              <div
                className={`text-2xl font-bold ${
                  loading ? "opacity-30" : "text-blue-400"
                }`}
              >
                {Number(convertedAmount).toLocaleString(undefined, {
                  maximumFractionDigits: 2, // Rounds to 2 decimal places and adds commas
                })}
              </div>
              <select
                value={targetCurrency}
                onChange={(e) => settargetCurrency(e.target.value)}
                className="bg-slate-700 text-sm p-2 rounded-lg outline-none font-bold"
              >
                {Object.keys(currency).map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* EXTRA INFO: Calculates the rate of exactly 1 unit for clarity */}
        <div className="mt-6 p-3 bg-blue-500/5 rounded-xl border border-blue-500/10 text-center">
          <p className="text-[10px] text-blue-400 font-medium tracking-widest uppercase">
            Current Rate: 1 {formCurrency} ={" "}
            {(convertedAmount / (amount || 1)).toFixed(6)} {targetCurrency}
          </p>
        </div>
      </div>
    </div>
  );
};

export default App;
