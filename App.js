// Olimia — versión completa (Expo / React Native).
// Inicio, suscripciones con ficha y ayuda, calendario, avisos,
// facturas y cobros con PDF, bienvenida paso a paso, planes,
// apariencia, notificaciones locales reales y privacidad.
// Datos de ejemplo editables: ningún dato personal. Todo se guarda
// solo en el dispositivo (AsyncStorage).
// BUILD DE PRUEBA interna: Plus y Familia desbloqueados sin cobro para
// poder testear todo. Antes de publicar en tiendas, poner TEST_BUILD=false
// (y activar el pago verificado de App Store / Google Play).
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Image, Linking, Modal, Platform, Pressable, ScrollView, Share,
  StyleSheet, Switch, Text, TextInput, useColorScheme, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  OFFSETS_BY_PLAN, requestNotificationPermission, sendTestNotification,
  syncChargeNotifications,
} from './notifications';

const LOGO = require('./assets/logo.png');
const KEY = 'olimia-state-v2';
const OLD_KEY = 'olimia-state-v1';
const VERSION = '1.3';
const TEST_BUILD = true;

const DEMO = [
  { id: '1', name: 'Netflix', category: 'Streaming', color: '#b20710', amount: 12.99, day: 22, cycle: 'Mensual', status: 'activa', history: [{ amount: 12.99, date: '2026-01-01', note: 'Precio inicial (ejemplo)' }] },
  { id: '2', name: 'Spotify', category: 'Música', color: '#148a3c', amount: 11.99, day: 5, cycle: 'Mensual', status: 'activa', history: [{ amount: 11.99, date: '2026-01-01', note: 'Precio inicial (ejemplo)' }] },
  { id: '3', name: 'Amazon Prime', category: 'Streaming', color: '#146eb4', amount: 4.99, day: 29, cycle: 'Mensual', status: 'activa', history: [] },
  { id: '4', name: 'Internet fibra', category: 'Hogar', color: '#7c3aed', amount: 24.99, day: 1, cycle: 'Mensual', status: 'activa', history: [] },
  { id: '5', name: 'Gimnasio', category: 'Salud', color: '#e8502f', amount: 29.99, day: 3, cycle: 'Mensual', status: 'activa', history: [] },
];

const DEMO_EVENTS = [
  { id: 'e1', subId: '1', name: 'Netflix', type: 'recibo', amount: 12.99, date: '2026-12-22', example: true, note: 'Recibo detectado en el email (ejemplo)' },
  { id: 'e2', subId: '2', name: 'Spotify', type: 'fallido', amount: 11.99, date: '2026-12-05', example: true, note: 'Intento de cobro fallido (ejemplo): revisa tu tarjeta' },
  { id: 'e3', subId: '4', name: 'Internet fibra', type: 'factura', amount: 24.99, date: '2026-12-01', example: true, note: 'Factura de fibra (ejemplo)' },
  { id: 'e4', subId: '1', name: 'Netflix', type: 'subida', amount: 14.99, date: '2027-01-22', example: true, note: 'Subida de tarifa detectada (ejemplo)' },
];

const CATALOG = [
  ['Netflix', 'Streaming', '#b20710', 12.99], ['Disney+', 'Streaming', '#113ccf', 8.99],
  ['HBO Max', 'Streaming', '#5822b4', 9.99], ['Amazon Prime', 'Streaming', '#146eb4', 4.99],
  ['Movistar Plus+', 'Streaming', '#019df4', 12], ['SkyShowtime', 'Streaming', '#6d28d9', 7.99],
  ['Filmin', 'Streaming', '#0ea5a4', 9.99], ['Crunchyroll', 'Streaming', '#f47521', 6.99],
  ['DAZN', 'Deporte', '#1a1a1a', 19.99], ['Spotify', 'Música', '#148a3c', 11.99],
  ['Apple Music', 'Música', '#fa2d48', 10.99], ['YouTube Premium', 'Streaming', '#c4302b', 13.99],
  ['Audible', 'Música', '#e77600', 9.99], ['iCloud+', 'Nube', '#3693f3', 2.99],
  ['Google One', 'Nube', '#4285f4', 1.99], ['Dropbox', 'Nube', '#0061ff', 11.99],
  ['PlayStation Plus', 'Juegos', '#0070d1', 8.99], ['Xbox Game Pass', 'Juegos', '#107c10', 12.99],
  ['Nintendo Switch Online', 'Juegos', '#e60012', 3.99], ['ChatGPT Plus', 'IA', '#10a37f', 20],
  ['Microsoft 365', 'Oficina', '#d83b01', 7], ['Adobe', 'Oficina', '#ed1c24', 12.99],
  ['Canva', 'Oficina', '#7d2ae8', 11.99], ['Notion', 'Oficina', '#111111', 10],
  ['Duolingo', 'Educación', '#58cc02', 6.99], ['Movistar', 'Telecom', '#019df4', 30],
  ['Vodafone', 'Telecom', '#e60000', 30], ['Orange', 'Telecom', '#ff7900', 30],
  ['Yoigo', 'Telecom', '#8e2a8b', 25], ['Digi', 'Telecom', '#0057b8', 16],
  ['Jazztel', 'Telecom', '#f26522', 28], ['Endesa', 'Hogar', '#00a19a', 60],
  ['Iberdrola', 'Hogar', '#5aa832', 60], ['Naturgy', 'Hogar', '#f26522', 50],
  ['Repsol', 'Hogar', '#ff6a00', 55], ['Mapfre', 'Seguros', '#d81e05', 25],
  ['Sanitas', 'Salud', '#0079c1', 40], ['Adeslas', 'Salud', '#0057a8', 38],
  ['Gimnasio', 'Salud', '#e8502f', 29.99], ['Alquiler', 'Hogar', '#8a6d3b', 700],
  ['Luz', 'Hogar', '#d97706', 70], ['Agua', 'Hogar', '#0284c7', 35],
  ['Gas', 'Hogar', '#dc2626', 45], ['Seguro de hogar', 'Seguros', '#475569', 15],
  ['Otro cargo', 'Otros', '#666666', 10],
].map(([name, category, color, amount], i) => ({ id: 'c' + i, name, category, color, amount }));

const PLANS = [
  { id: 'gratis', name: 'Gratis', price: '0 €', features: ['Hasta 5 suscripciones o recibos', 'Calendario de cobros', 'Total mensual y anual', 'Aviso 1 día antes de cada cobro', 'Guía paso a paso para darte de baja', 'Sin anuncios'] },
  { id: 'plus', name: 'Plus', price: '12,99 €/año · 29,99 € de por vida', features: ['Suscripciones y recibos ilimitados', 'Avisos 7, 3 y 1 día antes, a tu hora', 'Avisos de subidas de tarifa', 'Avisos de fin de pruebas gratuitas', 'Recibos de casa: luz, gas, móvil, seguros, alquiler', 'Modo familia y autónomo', 'Historial de precios y ahorro al cancelar'] },
  { id: 'familia', name: 'Familia', price: '19,99 €/año', features: ['Todo Plus para hasta 4 personas', 'Gastos compartidos de casa', 'Avisos para cada persona'] },
];

const ACCENTS = [
  { id: 'burdeos', name: 'Burdeos', color: '#7a1f2b', hero: '#2a0e16' },
  { id: 'dorado', name: 'Dorado champán', color: '#b08a3e', hero: '#141c33' },
  { id: 'egeo', name: 'Azul Egeo', color: '#1d6fb8', hero: '#0b2438' },
  { id: 'laurel', name: 'Verde laurel', color: '#3f7d4e', hero: '#10231a' },
];

const eur = (n) => Number(n || 0).toFixed(2).replace('.', ',') + ' €';
const eurParts = (n) => {
  const [int, cents] = Number(n || 0).toFixed(2).split('.');
  return { int: int.replace(/\B(?=(\d{3})+(?!\d))/g, '.'), cents };
};
const today0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const chargeInMonth = (y, m, day) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
const nextDate = (day) => {
  const now = today0();
  let d = chargeInMonth(now.getFullYear(), now.getMonth(), day);
  if (d < now) d = chargeInMonth(now.getFullYear(), now.getMonth() + 1, day);
  return d;
};
const fmtDate = (d) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const fmtISO = (iso) => {
  const d = new Date(String(iso) + 'T12:00:00');
  return Number.isNaN(d.getTime()) ? String(iso || '') : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
};
const daysUntil = (d) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - today0()) / 86400000);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Bloqueo de seguridad: nunca guardar tarjeta o IBAN completos.
const looksLikeSecret = (s) => {
  const digits = String(s || '').replace(/[\s-]/g, '');
  return /\d{13,19}/.test(digits) || /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/i.test(digits);
};

const DEFAULT_SETTINGS = {
  name: '', photoUri: '', mode: 'personal',
  plan: TEST_BUILD ? 'familia' : 'gratis', testUnlockApplied: TEST_BUILD,
  appearance: 'sistema', accent: 'burdeos',
  remind: true, notifyHour: 9, onboarded: false, emailProvider: '',
  notif: { antes: true, diaAntes: true, prueba: true, subida: true, fallido: true, recibo: true },
};

export default function App() {
  const scheme = useColorScheme();
  const [tab, setTab] = useState('Inicio');
  const [subs, setSubs] = useState(DEMO);
  const [events, setEvents] = useState(DEMO_EVENTS);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [notifInfo, setNotifInfo] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [invoicesOpen, setInvoicesOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState(null);
  const [query, setQuery] = useState('');
  const [invQuery, setInvQuery] = useState('');
  const [invFilter, setInvFilter] = useState('todos');
  const [sortBy, setSortBy] = useState('fecha');
  const [calDay, setCalDay] = useState(null);
  const [openHelp, setOpenHelp] = useState(null);
  const [welcomeStep, setWelcomeStep] = useState(0);
  const [welcomePicked, setWelcomePicked] = useState([]);
  const [deleteText, setDeleteText] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { plan, appearance, remind, notifyHour } = settings;
  const accent = ACCENTS.find((a) => a.id === settings.accent) || ACCENTS[0];
  const dark = appearance === 'oscuro' || (appearance === 'sistema' && scheme === 'dark');
  const t = dark
    ? { bg: '#0b0b10', card: '#1a1a22', text: '#f5f0e8', muted: '#a8a29a', line: '#2c2c38', glass: 'rgba(28,28,38,0.96)' }
    : { bg: '#ffffff', card: '#f7f5f2', text: '#1c1917', muted: '#6b6560', line: '#e7e2da', glass: 'rgba(255,255,255,0.96)' };
  t.accent = accent.color; t.hero = accent.hero;

  const setSetting = (patch) => setSettings((s) => ({ ...s, ...patch }));

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const s = JSON.parse(raw);
          if (Array.isArray(s.subs)) setSubs(s.subs);
          if (Array.isArray(s.events)) setEvents(s.events);
          if (s.settings) {
            const loadedSettings = { ...DEFAULT_SETTINGS, ...s.settings, notif: { ...DEFAULT_SETTINGS.notif, ...(s.settings.notif || {}) } };
            // La referencia a la foto vive en AsyncStorage; el archivo, en la
            // carpeta de documentos de la app. Si ya no existe (por ejemplo,
            // tras reinstalar), volvemos al logotipo de Olimia.
            if (loadedSettings.photoUri) {
              try {
                if (!new File(loadedSettings.photoUri).exists) loadedSettings.photoUri = '';
              } catch (e) { loadedSettings.photoUri = ''; }
            }
            if (!PLANS.some((x) => x.id === loadedSettings.plan)) loadedSettings.plan = 'gratis';
            // Al actualizar a esta build de prueba, desbloqueamos Familia
            // una sola vez (todo Plus incluido) sin cobro. Después se
            // puede cambiar de plan en Perfil para probar también Gratis.
            if (TEST_BUILD && !loadedSettings.testUnlockApplied) {
              loadedSettings.plan = 'familia';
              loadedSettings.testUnlockApplied = true;
            }
            setSettings(loadedSettings);
          }
        } else {
          // Migración desde la versión sencilla: se conservan cargos y ajustes,
          // y la bienvenida completa se muestra una vez.
          const old = await AsyncStorage.getItem(OLD_KEY);
          if (old) {
            const s = JSON.parse(old);
            if (Array.isArray(s.subs)) setSubs(s.subs.map((x) => ({ status: 'activa', history: [], ...x })));
            setSettings((prev) => ({
              ...prev,
              plan: TEST_BUILD ? 'familia' : (s.plan || prev.plan),
              testUnlockApplied: TEST_BUILD,
              appearance: s.appearance || prev.appearance,
              remind: typeof s.remind === 'boolean' ? s.remind : prev.remind,
              notifyHour: [8, 9, 10, 20].includes(s.notifyHour) ? s.notifyHour : prev.notifyHour,
            }));
          }
        }
      } catch (e) { /* datos corruptos: ejemplos */ }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify({ subs, events, settings })).catch(() => {});
  }, [subs, events, settings, loaded]);

  const active = useMemo(() => subs.filter((x) => x.status !== 'cancelada'), [subs]);
  const billable = useMemo(() => subs.filter((x) => x.status === 'activa' || !x.status), [subs]);

  useEffect(() => {
    if (!loaded) return;
    let alive = true;
    syncChargeNotifications(billable, { enabled: remind, plan, hour: notifyHour })
      .then((r) => {
        if (!alive) return;
        if (!remind) setNotifInfo('Avisos desactivados.');
        else if (r.permission && r.permission !== 'granted') setNotifInfo('Sin permiso de notificaciones: actívalo en Ajustes del móvil > Olimia > Notificaciones.');
        else setNotifInfo(r.scheduled + ' avisos programados en este móvil.');
      })
      .catch(() => { if (alive) setNotifInfo('No se pudieron programar los avisos.'); });
    return () => { alive = false; };
  }, [billable, remind, plan, notifyHour, loaded]);

  const sorted = useMemo(() => [...active].sort((a, b) =>
    sortBy === 'precio' ? Number(b.amount) - Number(a.amount) : nextDate(a.day) - nextDate(b.day)), [active, sortBy]);
  const total = billable.reduce((s, x) => s + Number(x.amount || 0), 0);
  const inDays = (n) => billable.filter((x) => daysUntil(nextDate(x.day)) <= n).reduce((s, x) => s + Number(x.amount || 0), 0);
  const paidThisMonth = billable.filter((x) => chargeInMonth(today0().getFullYear(), today0().getMonth(), x.day) < today0())
    .reduce((s, x) => s + Number(x.amount || 0), 0);
  const next = [...billable].sort((a, b) => nextDate(a.day) - nextDate(b.day))[0];
  const saved = subs.filter((x) => x.status === 'cancelada').reduce((s, x) => s + Number(x.amount || 0) * 12, 0);
  const detail = subs.find((x) => x.id === detailId) || null;

  const toggleRemind = async (value) => {
    if (value) {
      const permission = await requestNotificationPermission().catch(() => 'denied');
      if (permission !== 'granted') {
        Alert.alert('Permiso necesario', 'Para avisarte antes de cada cobro, Olimia necesita permiso de notificaciones. Puedes activarlo en Ajustes del móvil > Olimia > Notificaciones.');
      }
    }
    setSetting({ remind: value });
  };

  const testNotification = async () => {
    const permission = await sendTestNotification().catch(() => 'denied');
    Alert.alert(permission === 'granted' ? 'Aviso de prueba' : 'Sin permiso',
      permission === 'granted'
        ? 'Te llegará una notificación en 5 segundos. Bloquea la pantalla para verla como la verías de verdad.'
        : 'Activa las notificaciones de Olimia en los ajustes del móvil y vuelve a intentarlo.');
  };

  // ---------- Foto de perfil ----------
  // La foto elegida se copia a la carpeta de documentos de Olimia (la URI
  // temporal del selector puede caducar) y su referencia se guarda en
  // AsyncStorage dentro de settings.photoUri. Sin foto, se ve el logotipo.
  const profilePhotoSource = settings.photoUri ? { uri: settings.photoUri } : LOGO;

  const deletePhotoFile = (uri) => {
    if (!uri) return;
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
    } catch (e) { /* ya no estaba */ }
  };

  const pickProfilePhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permiso necesario',
          'Para elegir tu foto de perfil, Olimia necesita acceso a tus fotos. Puedes activarlo en Ajustes del móvil > Olimia > Fotos.',
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      const rawExt = String(asset.fileName || asset.uri).split('?')[0].split('.').pop()?.toLowerCase();
      const ext = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp'].includes(rawExt) ? rawExt : 'jpg';
      const destination = new File(Paths.document, 'profile-photo-' + Date.now() + '.' + ext);
      await new File(asset.uri).copy(destination);
      const previous = settings.photoUri;
      setSetting({ photoUri: destination.uri });
      if (previous && previous !== destination.uri) deletePhotoFile(previous);
    } catch (e) {
      Alert.alert('Foto de perfil', 'No se pudo guardar la foto elegida. Inténtalo de nuevo.');
    }
  };

  const removeProfilePhoto = () => {
    Alert.alert('Quitar foto', '¿Quitar tu foto de perfil? En su lugar se verá el logotipo de Olimia.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar foto', style: 'destructive',
        onPress: () => { deletePhotoFile(settings.photoUri); setSetting({ photoUri: '' }); },
      },
    ]);
  };

  const profilePhotoOptions = () => {
    const buttons = [
      { text: settings.photoUri ? 'Cambiar foto' : 'Elegir foto', onPress: pickProfilePhoto },
    ];
    if (settings.photoUri) buttons.push({ text: 'Quitar foto', style: 'destructive', onPress: removeProfilePhoto });
    buttons.push({ text: 'Cancelar', style: 'cancel' });
    Alert.alert('Foto de perfil', 'Tu foto se guarda solo en este dispositivo.', buttons);
  };

  const addSub = (item) => {
    if (plan === 'gratis' && active.length >= 5) {
      Alert.alert('Plan Gratis', TEST_BUILD
        ? 'Has llegado a 5 suscripciones en Gratis. En esta versión de prueba puedes activar Plus o Familia gratis en Perfil.'
        : 'Has llegado a 5 suscripciones. Pasa a Plus para añadir más (el pago se activará en las tiendas al publicar).');
      return;
    }
    setEditing({ id: String(Date.now()), name: item.name, category: item.category, color: item.color, amount: String(item.amount), day: '1', cycle: 'Mensual', status: 'activa', history: [], cancelUrl: '', payment: '', notes: '', trialEnd: '' });
    setAdding(false);
  };

  const saveEdit = () => {
    const amount = parseFloat(String(editing.amount).replace(',', '.'));
    const day = Math.max(1, Math.min(31, parseInt(editing.day, 10) || 1));
    if (!editing.name.trim() || !(amount > 0)) { Alert.alert('Revisa los datos', 'Pon un nombre y un importe mayor que 0.'); return; }
    if (editing.cancelUrl && !/^https:\/\//i.test(editing.cancelUrl.trim())) {
      Alert.alert('Enlace no seguro', 'El enlace de baja debe empezar por https://'); return;
    }
    if (looksLikeSecret(editing.payment) || looksLikeSecret(editing.notes)) {
      Alert.alert('Por tu seguridad', 'No guardes números completos de tarjeta o IBAN en Olimia. Escribe solo algo como «Visa ··1234».'); return;
    }
    const prev = subs.find((x) => x.id === editing.id);
    const history = [...(editing.history || [])];
    if (prev && Number(prev.amount) !== amount) {
      history.push({ amount, date: new Date().toISOString().slice(0, 10), note: 'Cambio de precio registrado por ti' });
    }
    if (!prev && history.length === 0) history.push({ amount, date: new Date().toISOString().slice(0, 10), note: 'Precio inicial' });
    const clean = { ...editing, amount, day, history };
    setSubs((p) => (p.some((x) => x.id === clean.id) ? p.map((x) => (x.id === clean.id ? clean : x)) : [...p, clean]));
    setEditing(null);
  };

  const removeSub = (item) => Alert.alert('Eliminar', '¿Eliminar ' + item.name + '?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => { setSubs((p) => p.filter((x) => x.id !== item.id)); setDetailId(null); } },
  ]);

  const setStatus = (item, status) => {
    setSubs((p) => p.map((x) => (x.id === item.id ? { ...x, status } : x)));
    if (status === 'cancelada') {
      Alert.alert('Marcada como cancelada', item.name + ' ya no contará en tus totales. Ahorro estimado: ' + eur(Number(item.amount) * 12) + ' al año.');
    }
  };

  const cancelGuide = (item) => {
    const steps = '1. Entra en tu cuenta de ' + item.name + ' desde su web o app oficial.\n'
      + '2. Busca Ajustes > Suscripción o Facturación.\n'
      + '3. Toca «Cancelar suscripción» y confirma hasta el final (a veces lo esconden tras varias pantallas).\n'
      + '4. Guarda el correo de confirmación.\n'
      + '5. Vuelve aquí y márcala como cancelada para sumar tu ahorro.';
    const buttons = [{ text: 'Entendido' }];
    if (item.cancelUrl && /^https:\/\//i.test(item.cancelUrl)) {
      buttons.unshift({ text: 'Abrir página de baja', onPress: () => Linking.openURL(item.cancelUrl).catch(() => {}) });
    }
    Alert.alert('Cómo darte de baja de ' + item.name, steps, buttons);
  };

  // ---------- Facturas y PDF ----------
  const invoiceHtml = (ev) => '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">'
    + '<style>body{font-family:-apple-system,Helvetica,Arial,sans-serif;margin:0;color:#1c1917}'
    + '.head{background:#2a0e16;color:#f3d9a4;padding:36px 40px}.brand{letter-spacing:8px;font-size:15px;font-weight:800}'
    + '.wrap{padding:36px 40px}.amount{font-size:44px;font-weight:800;margin:8px 0}'
    + '.label{text-transform:uppercase;letter-spacing:2px;font-size:11px;color:#8a8178;margin-top:22px}'
    + '.value{font-size:17px;margin-top:4px}.foot{margin-top:44px;color:#8a8178;font-size:12px;line-height:1.5}</style></head><body>'
    + '<div class="head"><div class="brand">OLIMIA</div><div style="margin-top:6px;color:#e8ded2">Ningún cargo te pilla por sorpresa</div></div>'
    + '<div class="wrap"><div class="label">' + esc(ev.type === 'factura' ? 'Factura' : ev.type === 'fallido' ? 'Intento de cobro' : ev.type === 'subida' ? 'Subida de tarifa' : 'Recibo') + (ev.example ? ' · Ejemplo' : '') + '</div>'
    + '<div class="amount">' + esc(eur(ev.amount)) + '</div>'
    + '<div class="label">Servicio</div><div class="value">' + esc(ev.name) + '</div>'
    + '<div class="label">Fecha</div><div class="value">' + esc(fmtISO(ev.date)) + '</div>'
    + (ev.note ? '<div class="label">Nota</div><div class="value">' + esc(ev.note) + '</div>' : '')
    + '<div class="foot">Resumen generado por Olimia con los datos guardados en tu dispositivo. '
    + 'No sustituye a la factura oficial de la empresa' + (ev.example ? '. Este documento es un ejemplo' : '') + '.</div>'
    + '</div></body></html>';

  const openPdf = async (ev) => {
    try { await Print.printAsync({ html: invoiceHtml(ev) }); }
    catch (e) { Alert.alert('PDF', 'No se pudo abrir el PDF en este dispositivo.'); }
  };
  const sharePdf = async (ev) => {
    try {
      const { uri } = await Print.printToFileAsync({ html: invoiceHtml(ev) });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Factura de ' + ev.name, UTI: 'com.adobe.pdf' });
      } else Alert.alert('Compartir', 'Compartir no está disponible en este dispositivo.');
    } catch (e) { Alert.alert('PDF', 'No se pudo generar el PDF.'); }
  };

  const saveInvoice = () => {
    const amount = parseFloat(String(invoiceForm.amount).replace(',', '.'));
    if (!invoiceForm.name.trim() || !(amount > 0)) { Alert.alert('Revisa los datos', 'Pon servicio e importe mayor que 0.'); return; }
    const match = subs.find((x) => x.name.toLowerCase() === invoiceForm.name.trim().toLowerCase());
    const ev = {
      id: String(Date.now()), subId: match ? match.id : '', name: invoiceForm.name.trim(),
      type: invoiceForm.type, amount, date: invoiceForm.date || new Date().toISOString().slice(0, 10),
      example: false, note: invoiceForm.note || 'Guardada a mano por ti',
    };
    setEvents((p) => [ev, ...p]);
    setInvoiceForm(null);
  };

  const exportData = async () => {
    const { photoUri, ...exportableSettings } = settings;
    const payload = JSON.stringify({
      app: 'Olimia', version: VERSION, exportedAt: new Date().toISOString(), subs, events,
      settings: { ...exportableSettings, hasProfilePhoto: !!photoUri },
    }, null, 2);
    try { await Share.share({ title: 'Mis datos de Olimia', message: payload }); } catch (e) { /* cancelado */ }
  };

  const deleteAll = () => {
    if (deleteText !== 'BORRAR') { Alert.alert('Confirmación', 'Escribe BORRAR para confirmar.'); return; }
    deletePhotoFile(settings.photoUri);
    setSubs([]); setEvents([]); setSettings({ ...DEFAULT_SETTINGS, onboarded: true });
    setDeleteOpen(false); setDeleteText(''); setTab('Inicio');
    Alert.alert('Datos borrados', 'Se han borrado todos tus datos de Olimia en este dispositivo.');
  };

  // ---------- Piezas de interfaz ----------
  const card = (children, style, key) => (
    <View key={key} style={[styles.card, { backgroundColor: t.card, borderColor: t.line }, style]}>{children}</View>
  );
  const chip = (label, selected, onPress, key) => (
    <Pressable key={key || label} onPress={onPress}
      style={[styles.chip, { borderColor: t.accent, backgroundColor: selected ? t.accent : 'transparent' }]}>
      <Text style={{ color: selected ? '#fff' : t.text, fontWeight: selected ? '700' : '400' }}>{label}</Text>
    </Pressable>
  );
  const avatar = (item, size) => (
    <View style={[styles.avatar, { backgroundColor: item.color || '#666', width: size || 46, height: size || 46, borderRadius: (size || 46) * 0.3 }]}>
      <Text style={[styles.avatarText, { fontSize: (size || 46) * 0.42 }]}>{String(item.name || '?').slice(0, 1)}</Text>
    </View>
  );
  const row = (item) => (
    <Pressable key={item.id} onPress={() => { setDetailId(item.id); setOpenHelp(null); }} onLongPress={() => removeSub(item)}>
      {card(
        <View style={styles.rowInner}>
          {avatar(item)}
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: t.text }]}>{item.name}{item.status === 'pausada' ? ' · pausada' : ''}</Text>
            <Text style={{ color: t.muted }}>{item.category} · cobra el {fmtDate(nextDate(item.day))}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.amount, { color: t.text }]}>{eur(item.amount)}</Text>
            <Text style={{ color: t.muted, fontSize: 12 }}>{eur(Number(item.amount) * 12)}/año</Text>
          </View>
        </View>, null, item.id)}
    </Pressable>
  );
  const section = (text) => <Text style={[styles.section, { color: t.text }]}>{text}</Text>;

  const renderHeader = () => (
    <View style={styles.header}>
      <Image source={LOGO} style={styles.logo} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: t.text }]}>{settings.name ? 'Hola, ' + settings.name : 'Olimia'}</Text>
        <Text style={{ color: t.muted }}>Ningún cargo te pilla por sorpresa</Text>
      </View>
      <Pressable style={[styles.iconBtn, { borderColor: t.line }]} onPress={() => setTab('Avisos')} accessibilityLabel="Avisos">
        <Ionicons name="notifications-outline" size={21} color={t.accent} />
      </Pressable>
      <Pressable style={[styles.plus, { backgroundColor: t.accent }]} onPress={() => setAdding(true)}>
        <Text style={styles.plusText}>+</Text>
      </Pressable>
    </View>
  );

  const renderInicio = () => {
    const parts = eurParts(total);
    const pct = total > 0 ? Math.min(1, paidThisMonth / total) : 0;
    return (
      <View>
        <View style={[styles.hero, { backgroundColor: t.hero }]}>
          <View style={styles.rowInner}>
            <Text style={{ color: '#c9a86a', flex: 1 }}>Total de este mes</Text>
            <View style={styles.pill}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{billable.length} cargos</Text></View>
          </View>
          <Text style={styles.heroAmount}>{parts.int}<Text style={styles.heroCents}>,{parts.cents} €</Text></Text>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: (pct * 100) + '%' }]} /></View>
          <Text style={{ color: '#e8ded2', marginTop: 8 }}>
            Ya ha salido {eur(paidThisMonth)} · queda {eur(Math.max(0, total - paidThisMonth))}
          </Text>
        </View>
        <View style={[styles.capsule, { backgroundColor: t.glass, borderColor: t.line }]}>
          {[['7 días', inDays(7), '#e8502f'], ['30 días', inDays(30), t.accent], ['Al año', total * 12, '#3f7d4e']].map(([label, value, dot], i) => (
            <View key={label} style={[styles.capsuleCell, i > 0 && { borderLeftWidth: 1, borderLeftColor: t.line }]}>
              <View style={styles.rowInner}>
                <View style={[styles.dot, { backgroundColor: dot }]} />
                <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
              </View>
              <Text style={[styles.capsuleValue, { color: t.text }]}>{eur(value)}</Text>
            </View>
          ))}
        </View>
        {next ? (
          <Pressable onPress={() => setDetailId(next.id)}>
            {card(<View>
              <Text style={{ color: t.muted }}>Próximo cargo</Text>
              <Text style={[styles.name, { color: t.text }]}>{next.name} · {eur(next.amount)}</Text>
              <Text style={{ color: t.muted }}>{fmtDate(nextDate(next.day))}{daysUntil(nextDate(next.day)) === 0 ? ' · hoy' : daysUntil(nextDate(next.day)) === 1 ? ' · mañana' : ' · en ' + daysUntil(nextDate(next.day)) + ' días'}</Text>
            </View>)}
          </Pressable>
        ) : null}
        <Pressable onPress={() => setInvoicesOpen(true)}>
          {card(<View style={styles.rowInner}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: t.text }]}>Facturas y cobros</Text>
              <Text style={{ color: t.muted }}>Recibos, facturas e intentos de cobro, con PDF.</Text>
            </View>
            <Text style={{ color: t.accent, fontSize: 22 }}>›</Text>
          </View>)}
        </Pressable>
        {section('Próximos cobros')}
        {sorted.slice(0, 4).map(row)}
        {sorted.length === 0 ? <Text style={{ color: t.muted }}>Aún no hay cargos. Pulsa + para añadir el primero.</Text> : null}
        {plan === 'gratis' ? (
          <Pressable onPress={() => setTab('Perfil')}>
            {card(<View>
              <Text style={[styles.name, { color: t.text }]}>Olimia Plus</Text>
              <Text style={{ color: t.muted }}>{TEST_BUILD
                ? 'Versión de prueba: activa Plus o Familia gratis en Perfil para testearlo todo. Usas ' + active.length + ' de 5 en Gratis.'
                : 'Ilimitadas, avisos de subidas y fin de pruebas por 12,99 €/año. Usas ' + active.length + ' de 5 en Gratis.'}</Text>
            </View>)}
          </Pressable>
        ) : null}
      </View>
    );
  };

  const renderLista = () => (
    <View>
      {section('Mis suscripciones')}
      <View style={styles.chips}>
        {chip('Por fecha', sortBy === 'fecha', () => setSortBy('fecha'))}
        {chip('Por precio', sortBy === 'precio', () => setSortBy('precio'))}
      </View>
      <Text style={{ color: t.muted, marginBottom: 10 }}>Toca una para ver su ficha y ayuda. Mantén pulsada para eliminarla.</Text>
      {sorted.map(row)}
      {subs.filter((x) => x.status === 'cancelada').length ? (
        <View>
          {section('Canceladas')}
          {subs.filter((x) => x.status === 'cancelada').map(row)}
          <Text style={{ color: t.muted }}>Ahorro estimado: {eur(saved)} al año.</Text>
        </View>
      ) : null}
    </View>
  );

  const renderCalendario = () => {
    const now = new Date();
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const selItems = calDay ? billable.filter((x) => chargeInMonth(now.getFullYear(), now.getMonth(), x.day).getDate() === calDay) : [];
    return (
      <View>
        {section('Calendario de cobros')}
        <Text style={{ color: t.muted, marginBottom: 10, textTransform: 'capitalize' }}>
          {now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })} · toca un día para ver el detalle
        </Text>
        <View style={styles.grid}>
          {Array.from({ length: days }, (_, i) => i + 1).map((d) => {
            const items = billable.filter((x) => chargeInMonth(now.getFullYear(), now.getMonth(), x.day).getDate() === d);
            const isToday = d === now.getDate();
            return (
              <Pressable key={d} onPress={() => setCalDay(d)}
                style={[styles.day, { borderColor: calDay === d ? t.accent : t.line, borderWidth: calDay === d ? 2 : 1, backgroundColor: items.length ? t.accent : t.card }]}>
                <Text style={{ color: items.length ? '#fff' : t.text, fontWeight: isToday ? '900' : '700' }}>{d}</Text>
                {items.slice(0, 2).map((x) => <Text key={x.id} numberOfLines={1} style={{ color: '#fff', fontSize: 8 }}>{x.name}</Text>)}
              </Pressable>
            );
          })}
        </View>
        {calDay ? (
          <View>
            {section('Día ' + calDay + ' · ' + eur(selItems.reduce((s, x) => s + Number(x.amount || 0), 0)))}
            {selItems.length ? selItems.map(row) : <Text style={{ color: t.muted }}>Sin cobros ese día.</Text>}
          </View>
        ) : sorted.map(row)}
      </View>
    );
  };

  const avisosList = () => {
    const list = [];
    billable.forEach((x) => {
      const d = nextDate(x.day); const diff = daysUntil(d);
      list.push({ id: 'c' + x.id, title: (diff === 0 ? 'Hoy te cobran ' : diff === 1 ? 'Mañana te cobran ' : 'En ' + diff + ' días te cobran ') + x.name + ': ' + eur(x.amount), sub: fmtDate(d) + ' · aviso ' + (remind ? 'activado' : 'desactivado'), subId: x.id });
      if (x.trialEnd) {
        const td = new Date(x.trialEnd + 'T12:00:00');
        if (!Number.isNaN(td.getTime()) && daysUntil(td) >= 0) {
          list.push({ id: 't' + x.id, title: 'Tu prueba gratuita de ' + x.name + ' termina el ' + fmtISO(x.trialEnd), sub: 'Cancela antes si no quieres que te cobren.', subId: x.id });
        }
      }
    });
    events.filter((e) => e.type === 'fallido' || e.type === 'subida').forEach((e) => {
      list.push({ id: 'e' + e.id, title: (e.type === 'fallido' ? 'Intento de cobro fallido: ' : 'Subida de tarifa: ') + e.name + ' · ' + eur(e.amount) + (e.example ? ' (ejemplo)' : ''), sub: e.note || fmtISO(e.date), subId: e.subId });
    });
    return list;
  };

  const renderAvisos = () => (
    <View>
      {section('Avisos')}
      {avisosList().map((a) => (
        <Pressable key={a.id} onPress={() => a.subId && setDetailId(a.subId)}>
          {card(<View>
            <Text style={[styles.name, { color: t.text }]}>{a.title}</Text>
            <Text style={{ color: t.muted }}>{a.sub}</Text>
          </View>, null, a.id)}
        </Pressable>
      ))}
      <Pressable onPress={() => setTab('Perfil')}>
        {card(<Text style={{ color: t.accent, fontWeight: '700' }}>Configurar notificaciones ›</Text>)}
      </Pressable>
    </View>
  );

  const notifToggle = (keyName, label) => (
    <View key={keyName} style={[styles.rowInner, { paddingVertical: 6 }]}>
      <Text style={{ flex: 1, color: t.text }}>{label}</Text>
      <Switch value={!!settings.notif[keyName]}
        onValueChange={(v) => setSetting({ notif: { ...settings.notif, [keyName]: v } })} />
    </View>
  );

  const renderPerfil = () => (
    <View>
      <View style={{ alignItems: 'center', marginVertical: 14 }}>
        <Pressable onPress={profilePhotoOptions} accessibilityRole="button"
          accessibilityLabel={settings.photoUri ? 'Cambiar foto de perfil' : 'Añadir foto de perfil'}>
          <Image source={profilePhotoSource}
            style={[styles.profilePhoto, { borderColor: t.accent }]} />
          <View style={[styles.photoBadge, { backgroundColor: t.accent, borderColor: t.bg }]}>
            <Text style={styles.photoBadgeText}>{settings.photoUri ? '✎' : '+'}</Text>
          </View>
        </Pressable>
        <Pressable onPress={profilePhotoOptions} style={{ marginTop: 8 }}>
          <Text style={{ color: t.accent, fontWeight: '700' }}>
            {settings.photoUri ? 'Cambiar foto de perfil' : 'Añadir tu foto de perfil'}
          </Text>
        </Pressable>
        {settings.photoUri ? (
          <Pressable onPress={removeProfilePhoto} style={{ marginTop: 6 }}>
            <Text style={{ color: '#c0392b', fontWeight: '600' }}>Quitar foto</Text>
          </Pressable>
        ) : (
          <Text style={{ color: t.muted, marginTop: 6, textAlign: 'center' }}>
            Sin foto se queda el logotipo de Olimia.
          </Text>
        )}
        <Text style={[styles.title, { color: t.text, marginTop: 10 }]}>{settings.name || 'Olimia'}</Text>
        <Text style={{ color: t.muted }}>Plan actual: {PLANS.find((p) => p.id === plan)?.name} · Modo {settings.mode}</Text>
        {TEST_BUILD ? (
          <Text style={{ color: t.accent, fontWeight: '800', marginTop: 4, textAlign: 'center' }}>
            Versión de prueba · Plus y Familia desbloqueados sin cobro
          </Text>
        ) : null}
        {saved > 0 ? <Text style={{ color: t.accent, fontWeight: '700', marginTop: 4 }}>Ahorro al cancelar: {eur(saved)}/año</Text> : null}
      </View>

      {section('Tu perfil')}
      <Text style={{ color: t.muted }}>Tu nombre</Text>
      <TextInput value={settings.name} onChangeText={(v) => setSetting({ name: v })} placeholder="¿Cómo te llamas?"
        placeholderTextColor={t.muted} style={[styles.input, { color: t.text, borderColor: t.line }]} />
      <Text style={{ color: t.muted }}>Cómo vas a usar Olimia</Text>
      <View style={styles.chips}>
        {[['personal', 'Personal'], ['familia', 'Familia'], ['autonomo', 'Autónomo']].map(([id, label]) =>
          chip(label, settings.mode === id, () => setSetting({ mode: id }), id))}
      </View>

      {section('Bienvenida paso a paso')}
      {card(<View>
        <Text style={{ color: t.muted }}>
          Repite la guía de inicio: tu nombre, modo de uso, primeros cargos, avisos y apariencia.
        </Text>
        <Pressable onPress={() => { setWelcomeStep(0); setSetting({ onboarded: false }); }} style={{ marginTop: 12 }}>
          <Text style={{ color: t.accent, fontWeight: '700' }}>Repetir la bienvenida</Text>
        </Pressable>
      </View>)}

      {section('Planes')}
      {TEST_BUILD ? (
        <Text style={{ color: t.muted, marginBottom: 10 }}>
          Estás en la versión de prueba: puedes activar Gratis, Plus y Familia sin pagar para testearlo todo. Al publicar en tiendas, Plus y Familia se pagarán con App Store y Google Play.
        </Text>
      ) : null}
      {PLANS.map((p) => (
        <Pressable key={p.id} onPress={() => {
          if (TEST_BUILD || p.id === 'gratis') setSetting({ plan: p.id });
          else Alert.alert('Pago en tiendas', 'Plus y Familia se activarán con el pago seguro de App Store y Google Play cuando Olimia se publique. En esta versión no se cobra nada y no se pueden activar gratis.');
        }}>
          {card(<View>
            <View style={styles.rowInner}>
              <Text style={[styles.name, { color: t.text, flex: 1 }]}>{p.name} · {p.price}{p.id === 'plus' ? '  ★ favorito' : ''}</Text>
              {plan === p.id ? (
                <View style={[styles.planBadge, { backgroundColor: t.accent }]}>
                  <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>ACTUAL</Text>
                </View>
              ) : null}
            </View>
            {p.features.map((f) => <Text key={f} style={{ color: t.muted }}>• {f}</Text>)}
            {TEST_BUILD && p.id !== 'gratis' ? (
              <Text style={{ color: t.accent, fontWeight: '800', marginTop: 8 }}>
                {plan === p.id ? '✓ Desbloqueado en esta prueba · Sin cobro' : 'Toca para activarlo gratis en esta prueba'}
              </Text>
            ) : null}
            {p.id === 'gratis' ? (
              <View style={{ marginTop: 8 }}>
                <Text style={{ color: t.muted }}>Uso: {active.length} de 5</Text>
                <View style={[styles.progressTrackLight, { marginTop: 6 }]}>
                  <View style={[styles.progressFill, { width: (Math.min(1, active.length / 5) * 100) + '%', backgroundColor: t.accent }]} />
                </View>
              </View>
            ) : null}
          </View>, plan === p.id ? { borderColor: t.accent, borderWidth: 2 } : null, p.id)}
        </Pressable>
      ))}

      {section('Apariencia')}
      <Text style={{ color: t.muted, marginBottom: 10 }}>
        El oscuro elegante premium solo aparece con el modo oscuro del móvil, salvo que lo elijas siempre aquí.
      </Text>
      <View style={styles.appearanceRow}>
        {[['sistema', 'Como el móvil'], ['claro', 'Claro'], ['oscuro', 'Oscuro premium']].map(([id, label]) => (
          <Pressable key={id} onPress={() => setSetting({ appearance: id })}
            style={[styles.appearanceOption, {
              borderColor: appearance === id ? t.accent : t.line,
              borderWidth: appearance === id ? 2 : 1,
              backgroundColor: t.card,
            }]}>
            <View style={styles.appearancePreview}>
              <View style={{ flex: 1, backgroundColor: id === 'oscuro' ? '#101018' : '#ffffff' }} />
              <View style={{ flex: 1, backgroundColor: id === 'claro' ? '#f1ece5' : '#23232f' }} />
              <View style={[styles.appearanceDot, { backgroundColor: t.accent }]} />
            </View>
            <Text style={{ color: t.text, fontWeight: appearance === id ? '800' : '600', textAlign: 'center' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ color: t.muted, marginBottom: 8 }}>Color elegante de acento (también tiñe Inicio y la barra inferior)</Text>
      <View style={styles.chips}>
        {ACCENTS.map((a) => (
          <Pressable key={a.id} onPress={() => setSetting({ accent: a.id })}
            style={[styles.chip, styles.rowInner, { borderColor: a.color, backgroundColor: settings.accent === a.id ? a.color : 'transparent' }]}>
            <View style={[styles.dot, { backgroundColor: settings.accent === a.id ? '#fff' : a.color }]} />
            <Text style={{ color: settings.accent === a.id ? '#fff' : t.text }}>{a.name}</Text>
          </Pressable>
        ))}
      </View>

      {section('Notificaciones')}
      {card(<View>
        <View style={styles.rowInner}>
          <Text style={{ flex: 1, color: t.text, fontWeight: '700' }}>Avisos antes del cobro</Text>
          <Switch value={remind} onValueChange={toggleRemind} />
        </View>
        <Text style={{ color: t.muted, marginVertical: 8 }}>
          Te aviso {(OFFSETS_BY_PLAN[plan] || [1]).join(', ')} día(s) antes de cada cobro. {notifInfo}
        </Text>
        <View style={styles.chips}>
          {[8, 9, 10, 20].map((h) => chip(h + ':00', notifyHour === h, () => setSetting({ notifyHour: h }), 'h' + h))}
        </View>
        {notifToggle('antes', 'Avisos antes del cobro según tu plan')}
        {notifToggle('diaAntes', 'Aviso el día anterior')}
        {notifToggle('prueba', 'Fin de pruebas gratuitas')}
        {notifToggle('subida', 'Subidas de tarifa')}
        {notifToggle('fallido', 'Cobros fallidos')}
        {notifToggle('recibo', 'Recibos nuevos del email')}
        <Pressable onPress={testNotification} style={{ marginTop: 10 }}>
          <Text style={{ color: t.accent, fontWeight: '700' }}>Probar una notificación</Text>
        </Pressable>
        <Text style={{ color: t.muted, marginTop: 8, fontSize: 12 }}>
          Vista previa: «{next ? 'Mañana te cobran ' + next.name + ': ' + eur(next.amount) : 'Así te avisará Olimia antes de cada cobro.'}»
        </Text>
      </View>)}

      {section('Email y facturas')}
      <Pressable onPress={() => setInvoicesOpen(true)}>
        {card(<View style={styles.rowInner}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: t.text }]}>Facturas y cobros</Text>
            <Text style={{ color: t.muted }}>{settings.emailProvider ? 'Email conectado (simulado): ' + settings.emailProvider : 'Conecta tu email o guarda facturas a mano.'}</Text>
          </View>
          <Text style={{ color: t.accent, fontSize: 22 }}>›</Text>
        </View>)}
      </Pressable>

      {section('Olimia a mano y actualizaciones')}
      {card(<View>
        <View style={styles.rowInner}>
          <Image source={LOGO} style={styles.logo} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: t.text }]}>Widget de Olimia</Text>
            <Text style={{ color: t.muted }}>{next ? 'Próximo: ' + next.name + ' · ' + eur(next.amount) + ' · ' + fmtDate(nextDate(next.day)) : 'Sin próximos cargos'} · Mes: {eur(total)}</Text>
          </View>
        </View>
        <Text style={{ color: t.muted, marginTop: 10 }}>
          iPhone: mantén pulsada la pantalla de inicio → + → Olimia. Android: mantén pulsado → Widgets → Olimia.
        </Text>
        <Text style={{ color: t.muted, marginTop: 6 }}>Versión actual: {VERSION}. Las actualizaciones llegarán por App Store y Google Play sin perder tus datos.</Text>
        <Pressable onPress={() => Alert.alert('Actualizaciones', 'Ya tienes la versión ' + VERSION + '. En esta versión de prueba la comprobación es simulada.')} style={{ marginTop: 10 }}>
          <Text style={{ color: t.accent, fontWeight: '700' }}>Buscar actualizaciones</Text>
        </Pressable>
      </View>)}

      {section('Privacidad y seguridad')}
      {card(<View>
        <Text style={{ color: t.muted }}>
          Esta versión guarda tus datos y tu foto de perfil solo en este dispositivo y no pide contraseñas de banco ni de email. No compartas esta copia con tus cargos reales.
        </Text>
        <Pressable onPress={exportData} style={{ marginTop: 12 }}>
          <Text style={{ color: t.accent, fontWeight: '700' }}>Descargar mis datos</Text>
        </Pressable>
        <Pressable onPress={() => setDeleteOpen(true)} style={{ marginTop: 12 }}>
          <Text style={{ color: '#c0392b', fontWeight: '700' }}>Borrar todos mis datos</Text>
        </Pressable>
      </View>)}
      <Text style={{ color: t.muted, textAlign: 'center', marginTop: 8 }}>Olimia {VERSION} · Sin anuncios · Tus datos, solo en tu dispositivo.</Text>
    </View>
  );

  const helpItems = (item) => [
    ['¿Cómo me doy de baja?', 'Entra en tu cuenta oficial de ' + item.name + ', busca Ajustes > Suscripción o Facturación y confirma la cancelación hasta el final. Guarda el correo de confirmación y márcala aquí como cancelada.'],
    ['¿Cuándo me cobran y cuándo me avisa Olimia?', 'Te cobran el día ' + item.day + ' de cada mes (' + fmtDate(nextDate(item.day)) + '). Olimia te avisa ' + (OFFSETS_BY_PLAN[plan] || [1]).join(', ') + ' día(s) antes a las ' + notifyHour + ':00, si los avisos están activados.'],
    ['¿Qué hago si me suben el precio?', 'Comprueba el nuevo importe en el recibo, edita la ficha con el precio nuevo (quedará en el historial) y valora si te sigue compensando o si te das de baja antes del próximo cobro.'],
    ['¿Cómo cambio precio, fecha o tarjeta?', 'El precio y el día se cambian con «Editar» en esta ficha. La tarjeta se cambia siempre en la web oficial de ' + item.name + ', nunca aquí: Olimia no guarda tarjetas completas.'],
    ['¿Y si no reconozco un cargo?', 'Revisa si es una prueba gratuita que se convirtió en cobro o una cuenta compartida. Si no lo reconoces, contacta con ' + item.name + ' y con tu banco para bloquearlo y reclamarlo.'],
    ['Pausar, dar de baja o eliminar: ¿qué diferencia hay?', 'Pausar deja de contar y de avisar temporalmente. Dar de baja marca que ya cancelaste y suma tu ahorro. Eliminar borra la ficha de Olimia.'],
  ];

  const renderDetail = () => {
    if (!detail) return null;
    const item = detail;
    const myEvents = events.filter((e) => e.subId === item.id);
    return (
      <Modal visible animationType="slide" onRequestClose={() => setDetailId(null)}>
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.rowInner}>
              {avatar(item, 58)}
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: t.text }]}>{item.name}</Text>
                <Text style={{ color: t.muted }}>{item.category} · {item.status || 'activa'}</Text>
              </View>
              <Pressable onPress={() => setDetailId(null)}><Text style={{ color: t.accent, fontWeight: '700', fontSize: 17 }}>Cerrar</Text></Pressable>
            </View>
            {card(<View>
              <Text style={{ color: t.muted }}>Precio actual</Text>
              <Text style={[styles.bigAmount, { color: t.text }]}>{eur(item.amount)}<Text style={{ fontSize: 16, color: t.muted }}> /mes</Text></Text>
              <Text style={{ color: t.muted }}>Próximo cobro: {fmtDate(nextDate(item.day))} · Al año: {eur(Number(item.amount) * 12)}</Text>
              {item.trialEnd ? <Text style={{ color: t.accent, marginTop: 4 }}>Prueba gratuita hasta el {fmtISO(item.trialEnd)}</Text> : null}
              {item.payment ? <Text style={{ color: t.muted, marginTop: 4 }}>Método de pago: {item.payment}</Text> : null}
            </View>)}
            {(item.history || []).length ? (
              <View>
                {section('Historial de precios')}
                {[...item.history].reverse().map((h, i) => card(
                  <View style={styles.rowInner}>
                    <Text style={{ flex: 1, color: t.text }}>{eur(h.amount)}</Text>
                    <Text style={{ color: t.muted }}>{fmtISO(h.date)}{h.note ? ' · ' + h.note : ''}</Text>
                  </View>, null, 'h' + i))}
              </View>
            ) : null}
            <Pressable style={[styles.button, { backgroundColor: t.accent }]} onPress={() => cancelGuide(item)}>
              <Text style={styles.buttonText}>Darme de baja paso a paso</Text>
            </Pressable>
            <View style={styles.chips}>
              {chip('Editar', false, () => setEditing({ ...item, amount: String(item.amount), day: String(item.day), cancelUrl: item.cancelUrl || '', payment: item.payment || '', notes: item.notes || '', trialEnd: item.trialEnd || '' }))}
              {item.status !== 'pausada'
                ? chip('Pausar', false, () => setStatus(item, 'pausada'))
                : chip('Reactivar', false, () => setStatus(item, 'activa'))}
              {item.status !== 'cancelada'
                ? chip('Marcar cancelada', false, () => setStatus(item, 'cancelada'))
                : chip('Volver a activa', false, () => setStatus(item, 'activa'))}
              {chip('Eliminar', false, () => removeSub(item))}
            </View>

            {section('Ayuda con ' + item.name)}
            {helpItems(item).map(([q, a], i) => (
              <Pressable key={q} onPress={() => setOpenHelp(openHelp === i ? null : i)}>
                {card(<View>
                  <Text style={[styles.name, { color: t.text }]}>{q} {openHelp === i ? '▾' : '›'}</Text>
                  {openHelp === i ? <Text style={{ color: t.muted, marginTop: 6 }}>{a}</Text> : null}
                </View>, null, q)}
              </Pressable>
            ))}

            {section('Facturas y cobros de ' + item.name)}
            {myEvents.length ? myEvents.map((e) => renderEvent(e)) : (
              <Text style={{ color: t.muted }}>Aún no hay facturas guardadas de {item.name}.</Text>
            )}
            <Pressable onPress={() => { setDetailId(null); setInvoicesOpen(true); }}>
              <Text style={[styles.close, { color: t.accent }]}>Ver todas las facturas y cobros ›</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    );
  };

  const typeLabel = { recibo: 'Recibo', factura: 'Factura', fallido: 'Intento fallido', subida: 'Subida de tarifa', nuevo: 'Servicio nuevo' };
  const renderEvent = (e) => card(
    <View>
      <View style={styles.rowInner}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: t.text }]}>{e.name}{e.example ? ' · Ejemplo' : ''}</Text>
          <Text style={{ color: t.muted }}>{typeLabel[e.type] || e.type} · {fmtISO(e.date)}</Text>
          {e.note ? <Text style={{ color: t.muted }}>{e.note}</Text> : null}
        </View>
        <Text style={[styles.amount, { color: t.text }]}>{eur(e.amount)}</Text>
      </View>
      <View style={styles.chips}>
        {chip('Abrir en PDF', true, () => openPdf(e), 'pdf' + e.id)}
        {chip('Compartir PDF', false, () => sharePdf(e), 'share' + e.id)}
        {e.type === 'subida' && e.subId ? chip('Actualizar precio', false, () => {
          setSubs((p) => p.map((x) => (x.id === e.subId
            ? { ...x, amount: e.amount, history: [...(x.history || []), { amount: e.amount, date: e.date, note: 'Subida detectada en facturas' }] } : x)));
          Alert.alert('Precio actualizado', e.name + ' ahora cuesta ' + eur(e.amount) + ' en Olimia.');
        }, 'upd' + e.id) : null}
        {chip('Borrar', false, () => setEvents((p) => p.filter((x) => x.id !== e.id)), 'del' + e.id)}
      </View>
    </View>, null, e.id);

  const renderInvoices = () => {
    const list = events
      .filter((e) => invFilter === 'todos' || e.type === invFilter)
      .filter((e) => e.name.toLowerCase().includes(invQuery.toLowerCase()))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return (
      <Modal visible={invoicesOpen} animationType="slide" onRequestClose={() => setInvoicesOpen(false)}>
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.rowInner}>
              <Text style={[styles.title, { color: t.text, flex: 1 }]}>Facturas y cobros</Text>
              <Pressable onPress={() => setInvoicesOpen(false)}><Text style={{ color: t.accent, fontWeight: '700', fontSize: 17 }}>Cerrar</Text></Pressable>
            </View>
            {card(<View>
              <Text style={[styles.name, { color: t.text }]}>Email y facturas</Text>
              <Text style={{ color: t.muted, marginVertical: 6 }}>
                {settings.emailProvider
                  ? 'Conectado (simulado) con ' + settings.emailProvider + '. En esta versión no se lee correo real: se muestran ejemplos para que veas cómo quedaría.'
                  : 'Conecta tu email para detectar recibos, intentos de cobro y subidas. En esta versión la conexión es simulada y no se lee correo real; la real llegará con permiso de solo lectura, nunca con tu contraseña.'}
              </Text>
              <View style={styles.chips}>
                {['Gmail', 'Outlook', 'iCloud', 'Otro'].map((p) => chip(p, settings.emailProvider === p,
                  () => setSetting({ emailProvider: settings.emailProvider === p ? '' : p }), p))}
              </View>
              {events.some((e) => e.example) ? (
                <Pressable onPress={() => setEvents((p) => p.filter((e) => !e.example))}>
                  <Text style={{ color: t.accent, fontWeight: '700' }}>Borrar ejemplos</Text>
                </Pressable>
              ) : null}
            </View>)}
            <TextInput value={invQuery} onChangeText={setInvQuery} placeholder="Buscar factura o servicio…"
              placeholderTextColor={t.muted} style={[styles.input, { color: t.text, borderColor: t.line }]} />
            <View style={styles.chips}>
              {[['todos', 'Todos'], ['recibo', 'Recibos'], ['factura', 'Facturas'], ['fallido', 'Fallidos'], ['subida', 'Subidas']].map(([id, label]) =>
                chip(label, invFilter === id, () => setInvFilter(id), id))}
            </View>
            {list.length ? list.map(renderEvent) : <Text style={{ color: t.muted }}>Sin resultados.</Text>}
            <Pressable style={[styles.button, { backgroundColor: t.accent }]}
              onPress={() => setInvoiceForm({ name: '', amount: '', date: new Date().toISOString().slice(0, 10), type: 'factura', note: '' })}>
              <Text style={styles.buttonText}>Guardar una factura a mano</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    );
  };

  const finishWelcome = () => {
    if (welcomePicked.length) {
      const picked = CATALOG.filter((c) => welcomePicked.includes(c.id));
      setSubs((prev) => {
        const names = new Set(prev.map((x) => x.name.toLowerCase()));
        const news = picked.filter((c) => !names.has(c.name.toLowerCase()))
          .map((c, i) => ({ id: 'w' + Date.now() + i, name: c.name, category: c.category, color: c.color, amount: c.amount, day: 1, cycle: 'Mensual', status: 'activa', history: [{ amount: c.amount, date: new Date().toISOString().slice(0, 10), note: 'Añadido en la bienvenida' }] }));
        return [...prev, ...news];
      });
    }
    setWelcomePicked([]);
    setSetting({ onboarded: true });
  };

  const renderWelcome = () => {
    if (!loaded || settings.onboarded) return null;
    const steps = 7;
    const nextBtn = (label, onPress) => (
      <Pressable style={[styles.button, { backgroundColor: t.accent }]} onPress={onPress}>
        <Text style={styles.buttonText}>{label}</Text>
      </Pressable>
    );
    return (
      <Modal visible animationType="slide">
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.rowInner}>
              <Image source={LOGO} style={styles.logo} />
              <View style={{ flex: 1 }}>
                <View style={styles.progressTrackLight}>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: t.accent, width: ((welcomeStep + 1) / steps * 100) + '%' }} />
                </View>
                <Text style={{ color: t.muted, marginTop: 4 }}>Paso {welcomeStep + 1} de {steps}</Text>
              </View>
              <Pressable onPress={finishWelcome}><Text style={{ color: t.accent, fontWeight: '700' }}>Saltar</Text></Pressable>
            </View>

            {welcomeStep === 0 ? (
              <View>
                {section('Bienvenido a Olimia')}
                <Text style={{ color: t.muted, fontSize: 16, lineHeight: 23 }}>
                  Ve tus suscripciones y recibos en un mismo sitio, sabe cuánto te saldrá de la cuenta y recibe avisos antes de cada cobro. Ningún cargo te pilla por sorpresa.
                </Text>
                {nextBtn('Empezar', () => setWelcomeStep(1))}
              </View>
            ) : welcomeStep === 1 ? (
              <View>
                {section('¿Cómo te llamas?')}
                <TextInput value={settings.name} onChangeText={(v) => setSetting({ name: v })} placeholder="Tu nombre"
                  placeholderTextColor={t.muted} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                {nextBtn('Continuar', () => setWelcomeStep(2))}
              </View>
            ) : welcomeStep === 2 ? (
              <View>
                {section('¿Cómo la vas a usar?')}
                {[['personal', 'Personal', 'Tus suscripciones y recibos.'], ['familia', 'Familia', 'Gastos compartidos de casa.'], ['autonomo', 'Autónomo', 'Cargos de tu actividad y facturas.']].map(([id, label, desc]) => (
                  <Pressable key={id} onPress={() => setSetting({ mode: id })}>
                    {card(<View>
                      <Text style={[styles.name, { color: t.text }]}>{label}{settings.mode === id ? ' ✓' : ''}</Text>
                      <Text style={{ color: t.muted }}>{desc}</Text>
                    </View>, settings.mode === id ? { borderColor: t.accent, borderWidth: 2 } : null, id)}
                  </Pressable>
                ))}
                {nextBtn('Continuar', () => setWelcomeStep(3))}
              </View>
            ) : welcomeStep === 3 ? (
              <View>
                {section('Añade tus primeros cargos')}
                <Text style={{ color: t.muted, marginBottom: 10 }}>Toca los que pagas. Luego podrás ajustar importe y día en cada ficha.</Text>
                <View style={styles.chips}>
                  {CATALOG.slice(0, 24).map((c) => chip(c.name, welcomePicked.includes(c.id),
                    () => setWelcomePicked((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id])), c.id))}
                </View>
                {nextBtn('Continuar', () => setWelcomeStep(4))}
              </View>
            ) : welcomeStep === 4 ? (
              <View>
                {section('Avisos antes de cada cobro')}
                <Text style={{ color: t.muted, marginBottom: 10 }}>Olimia te avisará en este móvil antes de que te cobren. Puedes cambiarlo en Perfil.</Text>
                <View style={[styles.rowInner, { marginBottom: 10 }]}>
                  <Text style={{ flex: 1, color: t.text, fontWeight: '700' }}>Activar avisos</Text>
                  <Switch value={remind} onValueChange={toggleRemind} />
                </View>
                <View style={styles.chips}>
                  {[8, 9, 10, 20].map((h) => chip(h + ':00', notifyHour === h, () => setSetting({ notifyHour: h }), 'wh' + h))}
                </View>
                {nextBtn('Continuar', () => setWelcomeStep(5))}
              </View>
            ) : welcomeStep === 5 ? (
              <View>
                {section('Apariencia')}
                <View style={styles.chips}>
                  {[['sistema', 'Como el móvil'], ['claro', 'Claro'], ['oscuro', 'Oscuro premium']].map(([id, label]) =>
                    chip(label, appearance === id, () => setSetting({ appearance: id }), 'wa' + id))}
                </View>
                <View style={styles.chips}>
                  {ACCENTS.map((a) => chip(a.name, settings.accent === a.id, () => setSetting({ accent: a.id }), 'wc' + a.id))}
                </View>
                {nextBtn('Continuar', () => setWelcomeStep(6))}
              </View>
            ) : (
              <View>
                {section('Todo listo' + (settings.name ? ', ' + settings.name : ''))}
                {card(<View>
                  <Text style={{ color: t.text }}>Modo: {settings.mode} · Plan: {PLANS.find((p) => p.id === plan)?.name}</Text>
                  <Text style={{ color: t.muted, marginTop: 6 }}>
                    {welcomePicked.length ? 'Añadirás ' + welcomePicked.length + ' cargo(s) nuevos. ' : ''}
                    Avisos {remind ? 'activados a las ' + notifyHour + ':00' : 'desactivados'}. Podrás repetir esta bienvenida desde Perfil.
                  </Text>
                </View>)}
                {nextBtn('Entrar en Olimia', finishWelcome)}
              </View>
            )}
            {welcomeStep > 0 ? (
              <Pressable onPress={() => setWelcomeStep(welcomeStep - 1)}>
                <Text style={[styles.close, { color: t.accent }]}>Atrás</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    );
  };

  const tabs = ['Inicio', 'Suscripciones', 'Calendario', 'Avisos', 'Perfil'];
  const icons = { Inicio: '⌂', Suscripciones: '▦', Calendario: '▤', Perfil: '●' };

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content}>
        {renderHeader()}
        {tab === 'Inicio' ? renderInicio()
          : tab === 'Suscripciones' ? renderLista()
          : tab === 'Calendario' ? renderCalendario()
          : tab === 'Avisos' ? renderAvisos()
          : renderPerfil()}
      </ScrollView>

      <View style={[styles.tabbar, { backgroundColor: t.glass, borderColor: t.line }]}>
        {tabs.map((x) => (
          <Pressable key={x} style={[styles.tab, tab === x && { backgroundColor: t.accent }]} onPress={() => setTab(x)}>
            {x === 'Perfil'
              ? <Image source={profilePhotoSource} style={[styles.tabLogo, settings.photoUri && styles.tabPhoto]} />
              : x === 'Avisos'
                ? <Ionicons name={tab === x ? 'notifications' : 'notifications-outline'} size={19} color={tab === x ? '#fff' : t.muted} />
                : <Text style={{ fontSize: 17, color: tab === x ? '#fff' : t.muted }}>{icons[x]}</Text>}
            <Text numberOfLines={1} style={{ fontSize: 9, color: tab === x ? '#fff' : t.muted, fontWeight: tab === x ? '700' : '400' }}>{x}</Text>
          </Pressable>
        ))}
      </View>

      {renderWelcome()}
      {renderDetail()}
      {renderInvoices()}

      <Modal visible={adding} animationType="slide" onRequestClose={() => setAdding(false)}>
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: t.text }]}>Añadir cargo</Text>
            <TextInput value={query} onChangeText={setQuery} placeholder="Buscar servicio…" placeholderTextColor={t.muted}
              style={[styles.input, { color: t.text, borderColor: t.line }]} />
            {CATALOG.filter((x) => x.name.toLowerCase().includes(query.toLowerCase())).map((x) => {
              const have = active.some((s) => s.name.toLowerCase() === x.name.toLowerCase());
              return (
                <Pressable key={x.id} onPress={() => addSub(x)}>
                  {card(<View style={styles.rowInner}>
                    {avatar(x)}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, { color: t.text }]}>{x.name}{have ? ' · Ya lo tienes' : ''}</Text>
                      <Text style={{ color: t.muted }}>{x.category}</Text>
                    </View>
                    <Text style={{ color: t.muted }}>{eur(x.amount)}</Text>
                  </View>, null, x.id)}
                </Pressable>
              );
            })}
            <Pressable onPress={() => setAdding(false)}><Text style={[styles.close, { color: t.accent }]}>Cerrar</Text></Pressable>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={!!editing} animationType="slide" onRequestClose={() => setEditing(null)}>
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: t.text }]}>Cargo</Text>
            {editing ? (
              <View>
                <Text style={{ color: t.muted }}>Nombre</Text>
                <TextInput value={editing.name} onChangeText={(v) => setEditing({ ...editing, name: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Importe (€)</Text>
                <TextInput value={String(editing.amount)} keyboardType="decimal-pad" onChangeText={(v) => setEditing({ ...editing, amount: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Día de cobro (1-31)</Text>
                <TextInput value={String(editing.day)} keyboardType="number-pad" onChangeText={(v) => setEditing({ ...editing, day: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Fin de prueba gratuita (AAAA-MM-DD, opcional)</Text>
                <TextInput value={editing.trialEnd || ''} placeholder="2027-01-15" placeholderTextColor={t.muted}
                  onChangeText={(v) => setEditing({ ...editing, trialEnd: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Método de pago (solo «Visa ··1234», nunca el número completo)</Text>
                <TextInput value={editing.payment || ''} onChangeText={(v) => setEditing({ ...editing, payment: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Enlace de baja (https://…, opcional)</Text>
                <TextInput value={editing.cancelUrl || ''} autoCapitalize="none" onChangeText={(v) => setEditing({ ...editing, cancelUrl: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Notas (sin tarjeta ni IBAN completos)</Text>
                <TextInput value={editing.notes || ''} multiline onChangeText={(v) => setEditing({ ...editing, notes: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Pressable style={[styles.button, { backgroundColor: t.accent }]} onPress={saveEdit}><Text style={styles.buttonText}>Guardar</Text></Pressable>
                <Pressable onPress={() => setEditing(null)}><Text style={[styles.close, { color: t.accent }]}>Cancelar</Text></Pressable>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={!!invoiceForm} animationType="slide" onRequestClose={() => setInvoiceForm(null)}>
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: t.text }]}>Guardar factura</Text>
            {invoiceForm ? (
              <View>
                <Text style={{ color: t.muted }}>Servicio</Text>
                <TextInput value={invoiceForm.name} onChangeText={(v) => setInvoiceForm({ ...invoiceForm, name: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Importe (€)</Text>
                <TextInput value={String(invoiceForm.amount)} keyboardType="decimal-pad" onChangeText={(v) => setInvoiceForm({ ...invoiceForm, amount: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Text style={{ color: t.muted }}>Fecha (AAAA-MM-DD)</Text>
                <TextInput value={invoiceForm.date} onChangeText={(v) => setInvoiceForm({ ...invoiceForm, date: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <View style={styles.chips}>
                  {[['factura', 'Factura'], ['recibo', 'Recibo'], ['fallido', 'Fallido'], ['subida', 'Subida']].map(([id, label]) =>
                    chip(label, invoiceForm.type === id, () => setInvoiceForm({ ...invoiceForm, type: id }), id))}
                </View>
                <Text style={{ color: t.muted }}>Nota</Text>
                <TextInput value={invoiceForm.note} onChangeText={(v) => setInvoiceForm({ ...invoiceForm, note: v })} style={[styles.input, { color: t.text, borderColor: t.line }]} />
                <Pressable style={[styles.button, { backgroundColor: t.accent }]} onPress={saveInvoice}><Text style={styles.buttonText}>Guardar</Text></Pressable>
                <Pressable onPress={() => setInvoiceForm(null)}><Text style={[styles.close, { color: t.accent }]}>Cancelar</Text></Pressable>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={deleteOpen} animationType="slide" onRequestClose={() => setDeleteOpen(false)}>
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: t.text }]}>Borrar todos mis datos</Text>
            <Text style={{ color: t.muted, marginVertical: 12 }}>
              Se borrarán tus cargos, facturas y ajustes de este dispositivo. Escribe BORRAR para confirmar.
            </Text>
            <TextInput value={deleteText} autoCapitalize="characters" onChangeText={setDeleteText}
              placeholder="BORRAR" placeholderTextColor={t.muted} style={[styles.input, { color: t.text, borderColor: t.line }]} />
            <Pressable style={[styles.button, { backgroundColor: '#c0392b' }]} onPress={deleteAll}>
              <Text style={styles.buttonText}>Borrar todo</Text>
            </Pressable>
            <Pressable onPress={() => setDeleteOpen(false)}><Text style={[styles.close, { color: t.accent }]}>Cancelar</Text></Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 18, paddingTop: 54, paddingBottom: 124 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  logo: { width: 52, height: 52, borderRadius: 14 },
  logoBig: { width: 104, height: 104, borderRadius: 26, marginBottom: 8 },
  profilePhoto: { width: 104, height: 104, borderRadius: 52, borderWidth: 3 },
  photoBadge: {
    position: 'absolute', right: 2, bottom: 2, width: 32, height: 32, borderRadius: 16,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  photoBadgeText: { color: '#fff', fontSize: 17, fontWeight: '800', lineHeight: 19 },
  planBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  appearanceRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  appearanceOption: { flex: 1, borderRadius: 16, padding: 10, gap: 8 },
  appearancePreview: { height: 52, borderRadius: 12, overflow: 'hidden', flexDirection: 'row' },
  appearanceDot: { position: 'absolute', right: 8, bottom: 8, width: 14, height: 14, borderRadius: 7 },
  title: { fontSize: 26, fontWeight: '800' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  plusText: { color: '#fff', fontSize: 28, lineHeight: 30 },
  hero: { borderRadius: 26, padding: 22, paddingBottom: 48 },
  heroAmount: { color: '#ffffff', fontSize: 52, fontWeight: '800', letterSpacing: -1, marginVertical: 6 },
  heroCents: { color: '#ffffff', fontSize: 26, fontWeight: '800' },
  pill: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  progressFill: { height: 7, borderRadius: 4, backgroundColor: '#f3d9a4' },
  progressTrackLight: { height: 6, borderRadius: 3, backgroundColor: 'rgba(127,127,127,0.25)', overflow: 'hidden' },
  capsule: {
    flexDirection: 'row', borderWidth: 1, borderRadius: 22, paddingVertical: 14,
    marginHorizontal: 12, marginTop: -34, marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  capsuleCell: { flex: 1, paddingHorizontal: 12 },
  capsuleValue: { fontSize: 16, fontWeight: '800', marginTop: 3 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 10 },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800' },
  name: { fontSize: 17, fontWeight: '700' },
  amount: { fontSize: 17, fontWeight: '800' },
  bigAmount: { fontSize: 36, fontWeight: '800', marginVertical: 4 },
  section: { fontSize: 21, fontWeight: '800', marginTop: 16, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  day: { width: '13%', minHeight: 46, borderRadius: 10, padding: 5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12, marginTop: 4 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 },
  input: { borderWidth: 1, borderRadius: 14, padding: 14, marginVertical: 8, fontSize: 16 },
  button: { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 12, marginBottom: 6 },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  close: { textAlign: 'center', fontWeight: '700', padding: 16 },
  tabbar: {
    position: 'absolute', left: 14, right: 14, bottom: Platform.OS === 'ios' ? 26 : 16,
    flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 6,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 2 },
  tabLogo: { width: 22, height: 22, borderRadius: 6 },
  tabPhoto: { borderRadius: 11 },
});
