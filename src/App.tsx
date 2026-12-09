import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Copy,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Tab = 'absen' | 'rekap' | 'karyawan';
type Shift = 1 | 2;
type Message = { type: 'success' | 'error'; text: string } | null;
type Staff = { id: string; name: string; created_at: string };
type Attendance = {
  id: string;
  staff_id: string | null;
  staff_name: string;
  work_date: string;
  shift: Shift;
  work_time: string;
  late_minutes: number;
  created_at: string;
};
type ShiftTime = { start: string; end: string };

const getWitaDate = (): Date => new Date(Date.now() + 8 * 60 * 60 * 1000);
const getToday = (): string => getWitaDate().toISOString().slice(0, 10);
const addDays = (date: string, days: number): string => {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
};
const minutesFromTime = (time: string): number => {
  const [hours, minutes] = normalizeTime(time).split(':').map(Number);
  return hours * 60 + minutes;
};
const getShiftTimes = (date: string): ShiftTime[] => {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 5 || day === 6
    ? [{ start: '10:00', end: '18:00' }, { start: '18:00', end: '02:00' }]
    : [{ start: '08:00', end: '16:00' }, { start: '16:00', end: '00:00' }];
};
const getLateMinutes = (date: string, time: string, shift: Shift): number => {
  if (!date || !time) return 0;
  let delay = minutesFromTime(time) - minutesFromTime(getShiftTimes(date)[shift - 1].start);
  if (delay < -720) delay += 1440;
  return Math.max(0, delay);
};
const formatDate = (date: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...options }).format(new Date(`${date}T00:00:00Z`));
const formatShortDate = (date: string): string => formatDate(date, { day: '2-digit', month: 'short' });
const formatRupiah = (value: number): string => `Rp${Math.abs(value).toLocaleString('id-ID')}`;
const formatClock = (): string => new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).format(new Date());
const normalizeTime = (time: string): string => time.replace(/\./g, ':');
const formatToday = (): string => new Date().toLocaleDateString('id-ID', {
  timeZone: 'Asia/Makassar', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('absen');
  const [staff, setStaff] = useState<Staff[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [clock, setClock] = useState(formatClock());
  const [todayLabel, setTodayLabel] = useState(formatToday());
  const [startDate, setStartDate] = useState(addDays(getToday(), -27));
  const [endDate, setEndDate] = useState(getToday());
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [workDate, setWorkDate] = useState(getToday());
  const [workTime, setWorkTime] = useState(formatClock().slice(0, 5));
  const [shift, setShift] = useState<Shift>(1);
  const [message, setMessage] = useState<Message>(null);
  const [newStaffName, setNewStaffName] = useState('');
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editingStaffName, setEditingStaffName] = useState('');

  const loadData = useCallback(async (): Promise<void> => {
    if (!supabase) {
      setMessage({ type: 'error', text: 'Penyimpanan belum terhubung. Muat ulang aplikasi setelah koneksi tersedia.' });
      setLoading(false);
      return;
    }

    setLoading(true);
    const [staffResult, attendanceResult, settingsResult] = await Promise.all([
      supabase.from('cashier_staff').select('id, name, created_at').order('name'),
      supabase.from('cashier_attendance').select('id, staff_id, staff_name, work_date, shift, work_time, late_minutes, created_at').order('work_date', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('cashier_settings').select('key, value').in('key', ['period_start', 'period_end']),
    ]);

    if (staffResult.error || attendanceResult.error || settingsResult.error) {
      setMessage({ type: 'error', text: 'Data belum bisa dimuat. Periksa koneksi lalu coba lagi.' });
      setLoading(false);
      return;
    }

    const settings = (settingsResult.data ?? []) as { key: string; value: string }[];
    const savedStart = settings.find((item) => item.key === 'period_start')?.value;
    const savedEnd = settings.find((item) => item.key === 'period_end')?.value;
    if (savedStart) setStartDate(savedStart);
    if (savedEnd) setEndDate(savedEnd);
    setStaff((staffResult.data ?? []) as Staff[]);
    setAttendance((attendanceResult.data ?? []) as Attendance[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
    const interval = window.setInterval(() => {
      setClock(formatClock());
      setTodayLabel(formatToday());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loadData]);

  const selectedStaff = staff.find((person) => person.id === selectedStaffId);
  const shiftTimes = getShiftTimes(workDate);
  const lateMinutes = getLateMinutes(workDate, workTime, shift);
  const periodAttendance = useMemo(
    () => attendance.filter((record) => record.work_date >= startDate && record.work_date <= endDate),
    [attendance, endDate, startDate],
  );
  const selectedStaffAttendance = useMemo(() => {
    if (!selectedStaff) return [];
    return periodAttendance
      .filter((record) => record.staff_id === selectedStaff.id || (!record.staff_id && record.staff_name.toLowerCase() === selectedStaff.name.toLowerCase()))
      .sort((first, second) => second.work_date.localeCompare(first.work_date) || second.created_at.localeCompare(first.created_at));
  }, [periodAttendance, selectedStaff]);
  const selectedStaffInfo = useMemo(() => ({
    present: selectedStaffAttendance.length,
    onTime: selectedStaffAttendance.filter((record) => record.late_minutes === 0).length,
    late: selectedStaffAttendance.filter((record) => record.late_minutes > 0).length,
    lateMinutes: selectedStaffAttendance.reduce((total, record) => total + record.late_minutes, 0),
  }), [selectedStaffAttendance]);
  const totalLateMinutes = periodAttendance.reduce((total, record) => total + record.late_minutes, 0);
  const totalDeductions = totalLateMinutes * 2000;
  const staffSummaries = useMemo(() => staff.map((person) => {
    const personAttendance = periodAttendance.filter((record) => record.staff_id === person.id || (!record.staff_id && record.staff_name.toLowerCase() === person.name.toLowerCase()));
    return {
      ...person,
      present: personAttendance.length,
      late: personAttendance.reduce((total, record) => total + record.late_minutes, 0),
    };
  }), [periodAttendance, staff]);

  const setPeriodSetting = async (key: string, value: string): Promise<void> => {
    if (!supabase) return;
    const { error } = await supabase.from('cashier_settings').upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) setMessage({ type: 'error', text: 'Periode belum tersimpan. Coba lagi.' });
  };

  const handleStartDate = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const value = event.target.value;
    setStartDate(value);
    if (value > endDate) setEndDate(addDays(value, 27));
    await setPeriodSetting('period_start', value);
    if (value > endDate) await setPeriodSetting('period_end', addDays(value, 27));
  };

  const handleEndDate = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const value = event.target.value;
    if (value && value < startDate) {
      setMessage({ type: 'error', text: 'Tanggal berakhir tidak boleh sebelum tanggal mulai.' });
      return;
    }
    setEndDate(value);
    await setPeriodSetting('period_end', value);
  };

  const handleSaveAttendance = async (): Promise<void> => {
    if (!supabase) return;
    if (!selectedStaff || !workDate || !workTime) {
      setMessage({ type: 'error', text: 'Pilih karyawan, tanggal shift, dan jam masuk terlebih dahulu.' });
      return;
    }
    const duplicate = attendance.some((record) => record.staff_id === selectedStaff.id && record.work_date === workDate && record.shift === shift);
    if (duplicate) {
      setMessage({ type: 'error', text: 'Absensi karyawan ini untuk shift tersebut sudah tercatat.' });
      return;
    }

    const normalizedWorkTime = normalizeTime(workTime);
    if (!/^\d{2}:\d{2}$/.test(normalizedWorkTime)) {
      setMessage({ type: 'error', text: 'Format jam belum valid. Pilih jam masuk kembali.' });
      return;
    }

    const { data, error } = await supabase.from('cashier_attendance').insert({
      staff_id: selectedStaff.id,
      staff_name: selectedStaff.name,
      work_date: workDate,
      shift,
      work_time: normalizedWorkTime,
      late_minutes: lateMinutes,
    }).select('id, staff_id, staff_name, work_date, shift, work_time, late_minutes, created_at').maybeSingle();

    if (error) {
      setMessage({ type: 'error', text: error.code === '23505' ? 'Absensi ini sudah tercatat.' : 'Absensi belum tersimpan. Coba lagi.' });
      return;
    }
    if (data) setAttendance((current) => [data as Attendance, ...current]);
    setMessage({ type: 'success', text: lateMinutes ? `Absensi tersimpan dengan denda ${formatRupiah(lateMinutes * 2000)}.` : 'Absensi tersimpan tepat waktu.' });
    setWorkDate(getToday());
    setWorkTime(formatClock().slice(0, 5));
  };

  const handleAddStaff = async (): Promise<void> => {
    if (!supabase) return;
    const name = newStaffName.trim().replace(/\s+/g, ' ');
    if (!name) {
      setMessage({ type: 'error', text: 'Tulis nama karyawan terlebih dahulu.' });
      return;
    }
    if (staff.some((person) => person.name.toLowerCase() === name.toLowerCase())) {
      setMessage({ type: 'error', text: 'Nama karyawan itu sudah ada.' });
      return;
    }
    const { data, error } = await supabase.from('cashier_staff').insert({ name }).select('id, name, created_at').maybeSingle();
    if (error) {
      setMessage({ type: 'error', text: 'Karyawan belum ditambahkan. Coba lagi.' });
      return;
    }
    if (data) setStaff((current) => [...current, data as Staff].sort((a, b) => a.name.localeCompare(b.name)));
    setNewStaffName('');
    setMessage({ type: 'success', text: 'Karyawan berhasil ditambahkan.' });
  };

  const handleRenameStaff = async (person: Staff): Promise<void> => {
    if (!supabase) return;
    const name = editingStaffName.trim().replace(/\s+/g, ' ');
    if (!name) {
      setMessage({ type: 'error', text: 'Nama karyawan tidak boleh kosong.' });
      return;
    }
    if (staff.some((item) => item.id !== person.id && item.name.toLowerCase() === name.toLowerCase())) {
      setMessage({ type: 'error', text: 'Nama karyawan itu sudah ada.' });
      return;
    }
    const { error } = await supabase.from('cashier_staff').update({ name }).eq('id', person.id);
    if (error) {
      setMessage({ type: 'error', text: 'Nama belum disimpan. Coba lagi.' });
      return;
    }
    const attendanceUpdate = await supabase.from('cashier_attendance').update({ staff_name: name }).eq('staff_id', person.id);
    if (attendanceUpdate.error) {
      setMessage({ type: 'error', text: 'Nama tersimpan, tetapi riwayat lama belum ikut diperbarui.' });
    } else {
      setAttendance((current) => current.map((record) => record.staff_id === person.id ? { ...record, staff_name: name } : record));
      setMessage({ type: 'success', text: 'Nama karyawan berhasil diperbarui.' });
    }
    setStaff((current) => current.map((item) => item.id === person.id ? { ...item, name } : item).sort((a, b) => a.name.localeCompare(b.name)));
    setEditingStaffId(null);
  };

  const handleDeleteStaff = async (person: Staff): Promise<void> => {
    if (!supabase || !window.confirm(`Hapus ${person.name} dari daftar karyawan? Riwayat absensinya tetap disimpan.`)) return;
    const { error } = await supabase.from('cashier_staff').delete().eq('id', person.id);
    if (error) {
      setMessage({ type: 'error', text: 'Karyawan belum dihapus. Coba lagi.' });
      return;
    }
    setStaff((current) => current.filter((item) => item.id !== person.id));
    if (selectedStaffId === person.id) setSelectedStaffId('');
    setMessage({ type: 'success', text: 'Karyawan dihapus. Riwayat absensinya tetap ada.' });
  };

  const handleCopySummary = async (): Promise<void> => {
    const summary = [`Rekap absensi ${formatShortDate(startDate)} - ${formatShortDate(endDate)}`, ...staffSummaries.map((person) => `${person.name}: ${person.present} hadir, telat ${person.late} menit, denda ${formatRupiah(person.late * 2000)}`)].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setMessage({ type: 'success', text: 'Rekap berhasil disalin.' });
    } catch {
      setMessage({ type: 'error', text: 'Rekap belum bisa disalin dari perangkat ini.' });
    }
  };

  const handleDeleteAttendance = async (record: Attendance): Promise<void> => {
    if (!supabase || !window.confirm(`Hapus absensi ${record.staff_name} pada ${formatShortDate(record.work_date)}?`)) return;
    const { error } = await supabase.from('cashier_attendance').delete().eq('id', record.id);
    if (error) {
      setMessage({ type: 'error', text: 'Absensi belum dihapus. Coba lagi.' });
      return;
    }
    setAttendance((current) => current.filter((item) => item.id !== record.id));
    setMessage({ type: 'success', text: 'Catatan absensi dihapus.' });
  };

  if (loading) {
    return <div className="loading-screen"><div className="loading-card"><div className="brand-mark"><ClipboardCheck size={24} /></div><h1>Absensi Kasir</h1><p>Menyiapkan ruang kerja Anda...</p><div className="loading-line" /></div></div>;
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-topline">
          <div className="brand-lockup">
            <div className="brand-mark"><ClipboardCheck size={22} strokeWidth={2.5} /></div>
            <div><p className="eyebrow">Ruang kerja toko</p><h1>Absensi Kasir</h1></div>
          </div>
          <div className="online-status"><span /> Tersimpan otomatis</div>
        </div>
        <div className="hero-main">
          <div><p className="eyebrow">Waktu sekarang · WITA</p><div className="clock"><Clock3 size={23} />{clock}</div><p className="hero-date">{todayLabel}</p></div>
          <div className="hero-decoration"><span /><span /><span /></div>
        </div>
        <div className="hero-stats">
          <div><span>Hadir periode ini</span><strong>{periodAttendance.length}<small> kali</small></strong></div>
          <div><span>Keterlambatan</span><strong>{totalLateMinutes}<small> menit</small></strong></div>
          <div><span>Total denda</span><strong>{formatRupiah(totalDeductions)}</strong></div>
        </div>
      </header>

      <main className="content">
        <section className="period-card">
          <div className="period-copy"><div className="section-icon"><CalendarDays size={18} /></div><div><p className="eyebrow">Periode laporan</p><h2>{formatShortDate(startDate)} – {formatShortDate(endDate)}</h2></div></div>
          <div className="period-fields"><label>Mulai<input type="date" value={startDate} onChange={handleStartDate} /></label><span>→</span><label>Selesai<input type="date" value={endDate} onChange={handleEndDate} /></label></div>
        </section>

        <nav className="tabs" aria-label="Navigasi utama">
          <button className={activeTab === 'absen' ? 'active' : ''} onClick={() => { setActiveTab('absen'); setMessage(null); }}><ClipboardCheck size={17} />Absen<span /></button>
          <button className={activeTab === 'rekap' ? 'active' : ''} onClick={() => { setActiveTab('rekap'); setMessage(null); }}><BarChart3 size={17} />Rekap<span /></button>
          <button className={activeTab === 'karyawan' ? 'active' : ''} onClick={() => { setActiveTab('karyawan'); setMessage(null); }}><UsersRound size={17} />Karyawan<span /></button>
        </nav>

        {message && <div className={`message ${message.type}`} role="status">{message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}<span>{message.text}</span><button aria-label="Tutup pesan" onClick={() => setMessage(null)}><X size={16} /></button></div>}

        {activeTab === 'absen' && <section className="workspace-grid">
          <div className="form-card card">
            <div className="card-heading"><div><p className="eyebrow">Langkah 01</p><h2>Catat kehadiran</h2></div><div className="heading-icon pink"><UserRound size={21} /></div></div>
            <label className="field-label">Nama karyawan<select value={selectedStaffId} onChange={(event) => setSelectedStaffId(event.target.value)}><option value="">Pilih karyawan</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
            <p className="helper-text">{selectedStaff ? `${selectedStaff.name} sudah hadir ${selectedStaffInfo.present} kali di periode ini.` : 'Pilih nama untuk mulai mencatat kehadiran.'}</p>
            {selectedStaff && <div className="selected-staff-info"><div className="selected-staff-heading"><div><p className="eyebrow">Informasi kehadiran</p><strong>{selectedStaff.name}</strong></div><span>Periode aktif</span></div><div className="attendance-stats-grid"><div><span>Total hadir</span><strong>{selectedStaffInfo.present}</strong><small>kali</small></div><div><span>Tepat waktu</span><strong className="success-number">{selectedStaffInfo.onTime}</strong><small>kali</small></div><div><span>Terlambat</span><strong className="danger-number">{selectedStaffInfo.late}</strong><small>catatan</small></div><div><span>Total denda</span><strong className="danger-number fine-number">{formatRupiah(selectedStaffInfo.lateMinutes * 2000)}</strong></div></div>{selectedStaffAttendance.length ? <div className="recent-attendance"><div className="recent-heading"><span>Shift terbaru</span><span>{selectedStaffAttendance.length} catatan</span></div>{selectedStaffAttendance.slice(0, 3).map((record) => <div className="recent-row" key={record.id}><div><strong>{formatShortDate(record.work_date)}</strong><span>Shift {record.shift} · masuk {record.work_time}</span></div><b className={record.late_minutes ? 'danger-text' : 'success-text'}>{record.late_minutes ? `${record.late_minutes} mnt terlambat` : 'Tepat waktu'}</b></div>)}</div> : <p className="no-attendance">Belum ada riwayat kehadiran di periode ini.</p>}</div>}
            <div className="field-grid"><label className="field-label">Tanggal shift<input type="date" value={workDate} onChange={(event) => setWorkDate(event.target.value)} /></label><label className="field-label">Jam masuk<input type="time" value={workTime} onChange={(event) => setWorkTime(event.target.value)} /></label></div>
            <div className="field-label">Pilih shift<div className="shift-grid">{shiftTimes.map((time, index) => { const currentShift = (index + 1) as Shift; return <button type="button" key={currentShift} className={`shift-option ${shift === currentShift ? 'active' : ''}`} onClick={() => setShift(currentShift)}><span>Shift {currentShift}</span><strong>{time.start} – {time.end}</strong></button>; })}</div></div>
            <div className={`attendance-preview ${lateMinutes ? 'late' : ''}`}><div className="preview-icon">{lateMinutes ? <AlertCircle size={20} /> : <Check size={20} />}</div><div><strong>{!workDate || !workTime ? 'Lengkapi data shift' : lateMinutes ? `Terlambat ${lateMinutes} menit` : 'Tepat waktu'}</strong><span>{lateMinutes ? `Denda yang tercatat ${formatRupiah(lateMinutes * 2000)}` : 'Tidak ada denda untuk kehadiran ini'}</span></div></div>
            <button className="primary-button full-button" onClick={handleSaveAttendance}><Check size={18} />Simpan absen<ChevronRight size={17} /></button>
          </div>
          <aside className="side-column"><div className="tip-card"><div className="tip-mark"><RefreshCw size={19} /></div><div><p className="eyebrow">Pola kerja hari ini</p><h3>{getShiftTimes(getToday())[0].start} – {getShiftTimes(getToday())[1].end} WITA</h3><p>Gunakan waktu masuk aktual agar denda tercatat otomatis.</p></div></div><div className="mini-card card"><div className="card-heading compact"><div><p className="eyebrow">Ringkasan hari ini</p><h2>{formatShortDate(getToday())}</h2></div><CalendarDays size={19} /></div><div className="mini-stat"><span>Karyawan tercatat</span><strong>{attendance.filter((record) => record.work_date === getToday()).length}</strong></div><div className="mini-stat"><span>Datang terlambat</span><strong className="danger-number">{attendance.filter((record) => record.work_date === getToday() && record.late_minutes > 0).length}</strong></div></div></aside>
        </section>}

        {activeTab === 'rekap' && <section className="report-layout"><div className="card report-card"><div className="card-heading"><div><p className="eyebrow">Performa tim</p><h2>Jumlah kehadiran</h2></div><div className="heading-icon green"><BarChart3 size={21} /></div></div><div className="summary-list">{staffSummaries.length ? staffSummaries.map((person) => <div className="summary-row" key={person.id}><div className="avatar">{person.name.charAt(0).toUpperCase()}</div><div className="summary-person"><strong>{person.name}</strong><span>{person.present} kali hadir · {person.late} menit terlambat</span></div><strong className="summary-fine">{formatRupiah(person.late * 2000)}</strong></div>) : <div className="empty-state"><UsersRound size={23} /><p>Belum ada karyawan di daftar.</p></div>}</div><button className="secondary-button full-button" onClick={handleCopySummary}><Copy size={17} />Salin rekap periode</button></div><div className="card history-card"><div className="card-heading"><div><p className="eyebrow">Log aktivitas</p><h2>Riwayat absensi</h2></div><span className="count-pill">{periodAttendance.length} catatan</span></div>{periodAttendance.length ? <div className="history-list">{periodAttendance.map((record) => <div className="history-row" key={record.id}><div className={`history-dot ${record.late_minutes ? 'late' : ''}`} /><div className="history-info"><strong>{record.staff_name}</strong><span>{formatShortDate(record.work_date)} · Shift {record.shift} · masuk {record.work_time}</span></div><div className="history-value">{record.late_minutes ? <strong className="danger-text">-{record.late_minutes} mnt</strong> : <strong className="success-text">Tepat waktu</strong>}<button aria-label={`Hapus absensi ${record.staff_name}`} onClick={() => void handleDeleteAttendance(record)}><Trash2 size={15} /></button></div></div>)}</div> : <div className="empty-state"><ClipboardCheck size={23} /><p>Belum ada absensi di periode ini.</p></div>}</div></section>}

        {activeTab === 'karyawan' && <section className="staff-layout"><div className="card add-staff-card"><div className="card-heading"><div><p className="eyebrow">Kelola tim</p><h2>Tambah karyawan</h2></div><div className="heading-icon pink"><Plus size={21} /></div></div><p className="card-description">Daftarkan semua kasir agar pencatatan shift lebih cepat.</p><label className="field-label">Nama karyawan<input value={newStaffName} onChange={(event) => setNewStaffName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void handleAddStaff(); }} placeholder="Contoh: Nia Putri" /></label><button className="primary-button full-button" onClick={() => void handleAddStaff()}><Plus size={18} />Tambah karyawan</button></div><div className="card staff-list-card"><div className="card-heading"><div><p className="eyebrow">Daftar aktif</p><h2>{staff.length} karyawan</h2></div><UsersRound size={20} /></div>{staff.length ? <div className="staff-list">{staff.map((person) => <div className="staff-row" key={person.id}><div className="avatar olive">{person.name.charAt(0).toUpperCase()}</div>{editingStaffId === person.id ? <div className="edit-staff"><input autoFocus value={editingStaffName} onChange={(event) => setEditingStaffName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void handleRenameStaff(person); if (event.key === 'Escape') setEditingStaffId(null); }} /><div><button aria-label="Simpan nama" onClick={() => void handleRenameStaff(person)}><Check size={16} /></button><button aria-label="Batalkan perubahan" onClick={() => setEditingStaffId(null)}><X size={16} /></button></div></div> : <><div className="staff-name"><strong>{person.name}</strong><span>Kasir aktif</span></div><div className="staff-actions"><button aria-label={`Edit ${person.name}`} onClick={() => { setEditingStaffId(person.id); setEditingStaffName(person.name); }}><Pencil size={16} /></button><button aria-label={`Hapus ${person.name}`} onClick={() => void handleDeleteStaff(person)}><Trash2 size={16} /></button></div></>}</div>)}</div> : <div className="empty-state"><UsersRound size={23} /><p>Tambahkan karyawan pertama Anda.</p></div>}</div></section>}
      </main>
    </div>
  );
}

export default App;
