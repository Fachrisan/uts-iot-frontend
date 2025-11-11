import React, { useEffect, useState } from "react";
import { RefreshCw, Download, Moon, Sun, TrendingUp, Thermometer, Droplets, Activity, ChevronLeft, ChevronRight } from "lucide-react";

const SensorDashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [relayStatus, setRelayStatus] = useState(null);
  const [relayMessage, setRelayMessage] = useState(null);
  const [isRelayBusy, setIsRelayBusy] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const res = await fetch("http://localhost:5000/api/data");
      if (!res.ok) throw new Error("Gagal mengambil data");
      const result = await res.json();
      setData(result);
      setLastUpdate(new Date());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const exportToCSV = () => {
    if (!data?.nilai_suhu_max_humid_max) return;
    const headers = ["ID", "Suhu", "Kelembapan", "Lux", "Waktu"];
    const rows = data.nilai_suhu_max_humid_max.map((item) => [item.id, item.suhu, item.humidity, item.lux ?? "", new Date(item.timestamp).toLocaleString("id-ID")]);
    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sensor-data-${Date.now()}.csv`;
    a.click();
  };

  const sendRelay = async (status) => {
    try {
      setIsRelayBusy(true);
      const res = await fetch("http://localhost:5000/api/relay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal");
      setRelayStatus(status);
      setRelayMessage(`Relay ${status}`);
      setTimeout(() => setRelayMessage(null), 3000);
    } catch (err) {
      setRelayMessage(err.message);
      setTimeout(() => setRelayMessage(null), 3000);
    } finally {
      setIsRelayBusy(false);
    }
  };

  const filteredData = data?.nilai_suhu_max_humid_max?.filter((item) => item.id.toString().includes(searchTerm) || item.suhu.toString().includes(searchTerm) || item.humidity.toString().includes(searchTerm)) || [];

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const bg = darkMode ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900" : "bg-gradient-to-br from-gray-50 to-gray-100";
  const card = darkMode ? "bg-gray-800/90" : "bg-white";
  const text = darkMode ? "text-white" : "text-gray-900";
  const textSec = darkMode ? "text-gray-400" : "text-gray-600";
  const border = darkMode ? "border-gray-700" : "border-gray-200";

  if (loading) {
    return (
      <div className={`min-h-screen ${bg} flex items-center justify-center`}>
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className={textSec}>Memuat data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen ${bg} flex items-center justify-center p-4`}>
        <div className={`${card} rounded-2xl shadow-2xl p-8 max-w-md border ${border}`}>
          <div className="text-red-500 text-xl font-semibold mb-2">Error</div>
          <p className={textSec}>{error}</p>
          <button onClick={fetchData} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${bg}`}>
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className={`${card} rounded-2xl shadow-xl border ${border} p-6`}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-3 rounded-xl">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className={`text-3xl font-bold ${text}`}>Dashboard Sensor IoT</h1>
                <p className={`text-sm ${textSec}`}>Update: {lastUpdate?.toLocaleTimeString("id-ID")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button onClick={fetchData} disabled={isRefreshing} className={`p-2 hover:bg-gray-700 rounded-lg`}>
                <RefreshCw className={`w-5 h-5 ${textSec} ${isRefreshing ? "animate-spin" : ""}`} />
              </button>
              <button onClick={exportToCSV} className={`p-2 hover:bg-gray-700 rounded-lg`}>
                <Download className={`w-5 h-5 ${textSec}`} />
              </button>
              <button onClick={() => setDarkMode(!darkMode)} className={`p-2 hover:bg-gray-700 rounded-lg`}>
                {darkMode ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5" />}
              </button>

              <div className={`flex items-center gap-2 border-l ${border} pl-3`}>
                <span className={textSec}>Relay:</span>
                <span className={`px-3 py-1 rounded-lg font-semibold ${relayStatus === "ON" ? "bg-green-600 text-white" : relayStatus === "OFF" ? "bg-red-600 text-white" : "bg-gray-600 text-white"}`}>{relayStatus || "—"}</span>
                <button onClick={() => sendRelay("ON")} disabled={isRelayBusy} className="px-3 py-1 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50">
                  ON
                </button>
                <button onClick={() => sendRelay("OFF")} disabled={isRelayBusy} className="px-3 py-1 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
                  OFF
                </button>
              </div>
            </div>
          </div>
          {relayMessage && <div className="mt-4 p-3 rounded-lg bg-blue-500/20 text-blue-400 text-sm">{relayMessage}</div>}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className={`${card} rounded-2xl shadow-lg border ${border} p-6 hover:shadow-2xl transition-all`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Thermometer className="w-5 h-5 text-orange-500" />
                  <p className={`text-sm font-semibold ${textSec}`}>SUHU MAX</p>
                </div>
                <p className={`text-4xl font-bold ${text}`}>
                  {data.suhumax}
                  <span className="text-2xl text-orange-500">°C</span>
                </p>
              </div>
              <div className="bg-gradient-to-br from-orange-500 to-red-600 p-3 rounded-xl">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className={`${card} rounded-2xl shadow-lg border ${border} p-6 hover:shadow-2xl transition-all`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Thermometer className="w-5 h-5 text-blue-500" />
                  <p className={`text-sm font-semibold ${textSec}`}>SUHU MIN</p>
                </div>
                <p className={`text-4xl font-bold ${text}`}>
                  {data.suhumin}
                  <span className="text-2xl text-blue-500">°C</span>
                </p>
              </div>
              <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-3 rounded-xl">
                <TrendingUp className="w-6 h-6 text-white rotate-180" />
              </div>
            </div>
          </div>

          <div className={`${card} rounded-2xl shadow-lg border ${border} p-6 hover:shadow-2xl transition-all`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-5 h-5 text-purple-500" />
                  <p className={`text-sm font-semibold ${textSec}`}>SUHU AVG</p>
                </div>
                <p className={`text-4xl font-bold ${text}`}>
                  {data.suhurata.toFixed(1)}
                  <span className="text-2xl text-purple-500">°C</span>
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-500 to-pink-600 p-3 rounded-xl">
                <Activity className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className={`${card} rounded-2xl shadow-lg border ${border} p-6 hover:shadow-2xl transition-all`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" />
                    <line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                  </svg>
                  <p className={`text-sm font-semibold ${textSec}`}>LUX AVG</p>
                </div>
                <p className={`text-4xl font-bold ${text}`}>
                  {data.luxrata ? data.luxrata.toFixed(1) : "-"}
                  <span className="text-2xl text-yellow-500"> lx</span>
                </p>
              </div>
              <div className="bg-gradient-to-br from-yellow-500 to-orange-500 p-3 rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className={`${card} rounded-2xl shadow-xl border ${border} overflow-hidden`}>
          <div className={`p-6 border-b ${border}`}>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <h2 className={`text-xl font-bold ${text}`}>Data Sensor</h2>
              <input
                type="text"
                placeholder="Cari..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`px-4 py-2 border ${border} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? "bg-gray-700 text-white" : "bg-white"}`}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={`${darkMode ? "bg-gray-700" : "bg-gray-100"} border-b ${border}`}>
                <tr>
                  <th className={`px-6 py-3 text-left text-xs font-bold ${textSec} uppercase`}>ID</th>
                  <th className={`px-6 py-3 text-left text-xs font-bold ${textSec} uppercase`}>Suhu</th>
                  <th className={`px-6 py-3 text-left text-xs font-bold ${textSec} uppercase`}>Kelembapan</th>
                  <th className={`px-6 py-3 text-left text-xs font-bold ${textSec} uppercase`}>Lux</th>
                  <th className={`px-6 py-3 text-left text-xs font-bold ${textSec} uppercase`}>Waktu</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${border}`}>
                {paginatedData.map((item, i) => (
                  <tr key={item.id} className={`${darkMode ? "hover:bg-gray-700" : "hover:bg-gray-50"} ${i % 2 === 0 ? (darkMode ? "bg-gray-800/30" : "bg-gray-50/50") : ""}`}>
                    <td className={`px-6 py-4 text-sm font-bold ${text}`}>#{item.id}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${item.suhu > 30 ? "bg-red-500 text-white" : "bg-orange-500 text-white"}`}>{item.suhu}°C</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${item.humidity > 70 ? "bg-blue-600 text-white" : "bg-blue-500 text-white"}`}>{item.humidity}%</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-yellow-500 text-white">{item.lux ?? "-"} lx</span>
                    </td>
                    <td className={`px-6 py-4 text-sm ${textSec}`}>
                      {new Date(item.timestamp).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className={`px-6 py-4 border-t ${border} flex items-center justify-between gap-4 flex-wrap`}>
            <div className={textSec}>
              Menampilkan {startIndex + 1}-{Math.min(endIndex, filteredData.length)} dari {filteredData.length}
            </div>
            <div className="flex items-center gap-2">
              <select value={rowsPerPage} onChange={(e) => setRowsPerPage(Number(e.target.value))} className={`px-2 py-1 border ${border} rounded-md ${darkMode ? "bg-gray-700 text-white" : "bg-white"}`}>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className={`p-2 rounded-md hover:bg-gray-700 ${currentPage === 1 ? "opacity-50" : ""}`}>
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className={textSec}>
                {currentPage}/{totalPages}
              </span>
              <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className={`p-2 rounded-md hover:bg-gray-700 ${currentPage === totalPages ? "opacity-50" : ""}`}>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SensorDashboard;
