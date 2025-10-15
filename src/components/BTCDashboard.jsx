import React, { useEffect, useRef, useState } from "react";
import SocketConnectionIndicator from "./SocketConnectionIndicator";
import ThemeToggle from "./ThemeToggle";

function BTCDashboard() {
  const tvContainerRef = useRef(null);
  const wsRef = useRef(null);
  const pingTimerRef = useRef(null);
  const retryTimeoutRef = useRef(null);

  const [theme, setTheme] = useState("light");
  const [connected, setConnected] = useState(false);
  const [retries, setRetries] = useState(0);

  const [price, setPrice] = useState(null);
  const [prevPrice, setPrevPrice] = useState(null);
  const [markPrice, setMarkPrice] = useState(null);
  const [high24, setHigh24] = useState(null);
  const [low24, setLow24] = useState(null);
  const [turnover24, setTurnover24] = useState(null);
  const [pctChange24, setPctChange24] = useState(null);

  const WS_URL = "wss://stream.bybit.com/v5/public/linear";

  const subscribeTicker = () => {
    const msg = {
      op: "subscribe",
      args: ["tickers.BTCUSDT"],
    };
    wsRef.current.send(JSON.stringify(msg));
  };

  const handleMessage = (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.topic && msg.topic.startsWith("tickers")) {
        const dat = Array.isArray(msg.data) ? msg.data[0] : msg.data;
        if (!dat) return;

        const last = parseFloat(dat.lastPrice ?? dat.last_price);
        const mark = parseFloat(dat.markPrice ?? dat.mark_price);
        const high = parseFloat(dat.high24h ?? dat.high_price);
        const low = parseFloat(dat.low24h ?? dat.low_price);
        const turnover = parseFloat(dat.turnover24h ?? dat.turnover);
        const pct = parseFloat(dat.price_24h_p ?? dat.change_24h_pct);

        if (!isNaN(last)) {
          setPrevPrice((p) => (p === null ? last : p));
          setPrice(last);
        }
        if (!isNaN(mark)) setMarkPrice(mark);
        if (!isNaN(high)) setHigh24(high);
        if (!isNaN(low)) setLow24(low);
        if (!isNaN(turnover)) setTurnover24(turnover);
        if (!isNaN(pct)) setPctChange24(pct);
      }
    } catch (e) {
      console.warn("parse error", e, raw);
    }
  };

  useEffect(() => {
    let mounted = true;

    const openWS = () => {
      if (!mounted) return;
      clearTimeout(retryTimeoutRef.current);
      wsRef.current = new WebSocket(WS_URL);

      wsRef.current.onopen = () => {
        setConnected(true);
        setRetries(0);
        subscribeTicker();
        pingTimerRef.current = setInterval(() => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ op: "ping" }));
          }
        }, 20_000);
      };

      wsRef.current.onmessage = (e) => {
        handleMessage(e.data);
      };

      wsRef.current.onclose = () => {
        setConnected(false);
        clearInterval(pingTimerRef.current);
        setRetries((old) => {
          const next = old + 1;
          const backoff = Math.min(30000, 1000 * 2 ** Math.min(next, 6));
          retryTimeoutRef.current = setTimeout(openWS, backoff);
          return next;
        });
      };

      wsRef.current.onerror = (err) => {
        console.error("websocket error", err);
        try {
          wsRef.current.close();
        } catch {
          console.log("error");
        }
      };
    };

    openWS();

    return () => {
      mounted = false;
      clearInterval(pingTimerRef.current);
      clearTimeout(retryTimeoutRef.current);
      try {
        wsRef.current && wsRef.current.close();
      } catch {
        console.log("error");
      }
    };
  }, []);

  const loadTVWidget = () => {
    if (!tvContainerRef.current) return;

    tvContainerRef.current.innerHTML = "";

    const widgetScript = document.createElement("script");
    widgetScript.src = "https://s3.tradingview.com/tv.js";
    widgetScript.onload = () => {
      if (window.TradingView) {
        new window.TradingView.widget({
          container_id: tvContainerRef.current.id,
          autosize: true,
          symbol: "BYBIT:BTCUSDT",
          interval: "15",
          timezone: "Etc/UTC",
          theme: theme === "dark" ? "Dark" : "Light",
          style: "1",
          toolbar_bg: theme === "dark" ? "#333" : "#f1f3f6",
          hide_side_toolbar: false,
          allow_symbol_change: true,
          details: true,
        });
      }
    };
    document.body.appendChild(widgetScript);
  };

  useEffect(() => {
    loadTVWidget();
  }, [theme]);

  const priceColorClass = () => {
    if (prevPrice === null || price === null) return "text-gray-500";
    if (price > prevPrice) return "text-green-500";
    if (price < prevPrice) return "text-red-500";
    return "text-gray-500";
  };

  return (
    <div
      style={{
        background: theme === "dark" ? "#0f1724" : "#fafafa",
        color: theme === "dark" ? "#fff" : "#111",
        minHeight: "100vh",
      }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h1>BTC / USDT Dashboard</h1>
          <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
            <ThemeToggle theme={theme} setTheme={setTheme} />
            <SocketConnectionIndicator connected={connected} />
          </div>
        </header>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: 16,
            marginTop: 24,
          }}
        >
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: theme === "dark" ? "#1e293b" : "#fff",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <div>Last Price</div>
                <div
                  style={{ fontSize: 32, fontWeight: "bold" }}
                  className={priceColorClass()}
                >
                  {price != null ? price.toFixed(2) : "--"}
                </div>
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  Mark: {markPrice != null ? markPrice.toFixed(2) : "--"}
                </div>
              </div>
            </div>
            <div
              style={{
                marginTop: 16,
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: 12,
              }}
            >
              <div>
                <div style={{ opacity: 0.7 }}>24h High</div>
                <div>{high24 != null ? high24.toFixed(2) : "--"}</div>
              </div>
              <div>
                <div style={{ opacity: 0.7 }}>24h Low</div>
                <div>{low24 != null ? low24.toFixed(2) : "--"}</div>
              </div>
              <div>
                <div style={{ opacity: 0.7 }}>24h Turnover</div>
                <div>{turnover24 != null ? turnover24.toFixed(2) : "--"}</div>
              </div>
              <div>
                <div style={{ opacity: 0.7 }}>24h Change</div>
                <div
                  style={{
                    color:
                      pctChange24 != null
                        ? pctChange24 >= 0
                          ? "lightgreen"
                          : "salmon"
                        : "inherit",
                  }}
                >
                  {pctChange24 != null ? pctChange24.toFixed(2) + "%" : "--"}
                </div>
              </div>
            </div>

            <div style={{ marginTop: 12, fontSize: 12, opacity: 0.8 }}>
              WebSocket retries: {retries}
            </div>
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: theme === "dark" ? "#1e293b" : "#fff",
              minHeight: 420,
            }}
          >
            <div
              id="tv-widget-container"
              ref={tvContainerRef}
              style={{ width: "100%", height: "100%" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default BTCDashboard;
