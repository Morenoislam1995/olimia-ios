import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Switch,
  Text, TextInput, useColorScheme, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  OFFSETS_BY_PLAN, requestNotificationPermission, sendTestNotification,
  syncChargeNotifications,
} from './notifications';

const LOGO = require('./assets/logo.png');
const KEY = 'olimia-state-v1';

// Datos de ejemplo editables. No son datos de ninguna persona real.
const DEMO = [
  { id: '1', name: 'Netflix', category: 'Streaming', color: '#b20710', amount: 12.99, day: 22, cycle: 'Mensual' },
  { id: '2', name: 'Spotify', category: 'Música', color: '#148a3c', amount: 11.99, day: 5, cycle: 'Mensual' },
  { id: '3', name: 'Amazon Prime', category: 'Streaming', color: '#146eb4', amount: 4.99, day: 29, cycle: 'Mensual' },
  { id: '4', name: 'Internet fibra', category: 'Hogar', color: '#7c3aed', amount: 24.99, day: 1, cycle: 'Mensual' },
  { id: '5', name: 'Gimnasio', category: 'Salud', color: '#e8502f', amount: 29.99, day: 3, cycle: 'Mensual' },
];

const CATALOG = [
  ['Netflix', 'Streaming', '#b20710', 12.99], ['Spotify', 'Música', '#148a3c', 11.99],
  ['Amazon Prime', 'Streaming', '#146eb4', 4.99], ['Disney+', 'Streaming', '#113ccf', 8.99],
  ['HBO Max', 'Streaming', '#5822b4', 9.99], ['DAZN', 'Deporte', '#1a1a1a', 19.99],
  ['YouTube Premium', 'Streaming', '#c4302b', 13.99], ['Apple Music', 'Música', '#fa2d48', 10.99],
  ['iCloud+', 'Nube', '#3693f3', 2.99], ['Google One', 'Nube', '#4285f4', 1.99],
  ['PlayStation Plus', 'Juegos', '#0070d1', 8.99], ['Xbox Game Pass', 'Juegos', '#107c10', 12.99],
  ['ChatGPT Plus', 'IA', '#10a37f', 20], ['Microsoft 365', 'Oficina', '#d83b01', 7],
  ['Movistar', 'Telecom', '#019df4', 30], ['Vodafone', 'Telecom', '#e60000', 30],
  ['Orange', 'Telecom', '#ff7900', 30], ['Digi', 'Telecom', '#0057b8', 16],
  ['Endesa', 'Hogar', '#00a19a', 60], ['Iberdrola', 'Hogar', '#5aa832', 60],
  ['Naturgy', 'Hogar', '#f26522', 50], ['Mapfre', 'Seguros', '#d81e05', 25],
  ['Sanitas', 'Salud', '#0079c1', 40], ['Gimnasio', 'Salud', '#e8502f', 29.99],
  ['Alquiler', 'Hogar', '#8a6d3b', 700], ['Otro cargo', 'Otros', '#666666', 10],
].map(([name, category, color, amount], i) => ({ id: 'c' + i, name, category, color, amount }));

const PLANS = [
  { id: 'gratis', name: 'Gratis', price: '0 €', features: ['Hasta 5 suscripciones', 'Calendario de cobros', 'Aviso 1 día antes', 'Sin anuncios'] },
  { id: 'plus', name: 'Plus', price: '12,99 €/año · 29,99 € de por vida', features: ['Ilimitadas', 'Avisos 7, 3 y 1 día antes', 'Subidas de tarifa', 'Fin de pruebas gratuitas', 'Recibos de casa'] },
  { id: 'familia', name: 'Familia', price: '19,99 €/año', features: ['Todo Plus para hasta 4 personas', 'Gastos compartidos', 'Avisos para cada persona'] },
];

const eur = (n) => n.toFixed(2).replace('.', ',') + ' €';
const nextDate = (day) => {
  const now = new Date();
  let d = new Date(now.getFullYear(), now.getMonth(), Math.min(day, 28));
  if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
    d = new Date(now.getFullYear(), now.getMonth() + 1, Math.min(day, 28));
  }
  return d;
};
const fmtDate = (d) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

export default function App() {
  const scheme = useColorScheme();
  const [tab, setTab] = useState('Inicio');
  const [subs, setSubs] = useState(DEMO);
  const [plan, setPlan] = useState('gratis');
  const [appearance, setAppearance] = useState('sistema'); // sistema | claro | oscuro
  const [remind, setRemind] = useState(true);
  const [notifyHour, setNotifyHour] = useState(9);
  const [notifInfo, setNotifInfo] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState('');
  const [loaded, setLoaded] = useState(false);

  const dark = appearance === 'oscuro' || (appearance === 'sistema' && scheme === 'dark');
  const t = dark
    ? { bg: '#0b0b10', card: '#1a1a22', text: '#f5f0e8', muted: '#a8a29a', line: '#2c2c38', accent: '#c9a86a', hero: '#1c0f16' }
    : { bg: '#ffffff', card: '#f7f5f2', text: '#1c1917', muted: '#6b6560', line: '#e7e2da', accent: '#7a1f2b', hero: '#2a0e16' };

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      if (raw) {
        try {
          const s = JSON.parse(raw);
          if (Array.isArray(s.subs)) setSubs(s.subs);
          if (s.plan) setPlan(s.plan);
          if (s.appearance) setAppearance(s.appearance);
          if (typeof s.remind === 'boolean') setRemind(s.remind);
          if ([8, 9, 10, 20].includes(s.notifyHour)) setNotifyHour(s.notifyHour);
        } catch (e) { /* datos corruptos: se usan los ejemplos */ }
      }
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify({ subs, plan, appearance, remind, notifyHour })).catch(() => {});
  }, [subs, plan, appearance, remind, notifyHour, loaded]);

  // Notificaciones reales: al cargar y cada vez que cambian cargos o ajustes
  // se cancelan los avisos anteriores y se programan los nuevos.
  useEffect(() => {
    if (!loaded) return;
    let alive = true;
    syncChargeNotifications(subs, { enabled: remind, plan, hour: notifyHour })
      .then((r) => {
        if (!alive) return;
        if (!remind) setNotifInfo('Avisos desactivados.');
        else if (r.permission && r.permission !== 'granted') setNotifInfo('Sin permiso de notificaciones: actívalo en los ajustes del móvil.');
        else setNotifInfo(r.scheduled + ' avisos programados en este móvil.');
      })
      .catch(() => { if (alive) setNotifInfo('No se pudieron programar los avisos.'); });
    return () => { alive = false; };
  }, [subs, remind, plan, notifyHour, loaded]);

  const toggleRemind = async (value) => {
    if (value) {
      const permission = await requestNotificationPermission().catch(() => 'denied');
      if (permission !== 'granted') {
        Alert.alert('Permiso necesario', 'Para avisarte antes de cada cobro, Olimia necesita permiso de notificaciones. Puedes activarlo en Ajustes del móvil > Olimia > Notificaciones.');
      }
    }
    setRemind(value);
  };

  const testNotification = async () => {
    const permission = await sendTestNotification().catch(() => 'denied');
    Alert.alert(
      permission === 'granted' ? 'Aviso de prueba' : 'Sin permiso',
      permission === 'granted'
        ? 'Te llegará una notificación en 5 segundos. Bloquea la pantalla para verla como la verías de verdad.'
        : 'Activa las notificaciones de Olimia en los ajustes del móvil y vuelve a intentarlo.',
    );
  };

  const sorted = useMemo(() => [...subs].sort((a, b) => nextDate(a.day) - nextDate(b.day)), [subs]);
  const total = subs.reduce((s, x) => s + Number(x.amount || 0), 0);
  const next = sorted[0];

  const addSub = (item) => {
    if (plan === 'gratis' && subs.length >= 5) {
      Alert.alert('Plan Gratis', 'Has llegado a 5 suscripciones. Pasa a Plus para añadir más (en esta versión el pago aún no está activo).');
      return;
    }
    setEditing({ id: String(Date.now()), name: item.name, category: item.category, color: item.color, amount: String(item.amount), day: '1', cycle: 'Mensual' });
    setAdding(false);
  };

  const saveEdit = () => {
    const amount = parseFloat(String(editing.amount).replace(',', '.'));
    const day = Math.max(1, Math.min(31, parseInt(editing.day, 10) || 1));
    if (!editing.name.trim() || !(amount > 0)) { Alert.alert('Revisa los datos', 'Pon un nombre y un importe mayor que 0.'); return; }
    const clean = { ...editing, amount, day };
    setSubs((prev) => prev.some((x) => x.id === clean.id) ? prev.map((x) => (x.id === clean.id ? clean : x)) : [...prev, clean]);
    setEditing(null);
  };

  const removeSub = (item) => Alert.alert('Eliminar', '¿Eliminar ' + item.name + '?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => setSubs((p) => p.filter((x) => x.id !== item.id)) },
  ]);

  const Card = ({ children, style }) => <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }, style]}>{children}</View>;
  const Row = ({ item }) => (
    <Pressable onPress={() => setEditing({ ...item, amount: String(item.amount), day: String(item.day) })} onLongPress={() => removeSub(item)}>
      <Card style={styles.row}>
        <View style={[styles.avatar, { backgroundColor: item.color }]}><Text style={styles.avatarText}>{item.name.slice(0, 1)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: t.text }]}>{item.name}</Text>
          <Text style={{ color: t.muted }}>{item.category} · cobra el {fmtDate(nextDate(item.day))}</Text>
        </View>
        <Text style={[styles.amount, { color: t.text }]}>{eur(Number(item.amount))}</Text>
      </Card>
    </Pressable>
  );

  const Header = () => (
    <View style={styles.header}>
      <Image source={LOGO} style={styles.logo} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: t.text }]}>Olimia</Text>
        <Text style={{ color: t.muted }}>Ningún cargo te pilla por sorpresa</Text>
      </View>
      <Pressable style={[styles.plus, { backgroundColor: t.accent }]} onPress={() => setAdding(true)}>
        <Text style={styles.plusText}>+</Text>
      </Pressable>
    </View>
  );

  const Inicio = () => (
    <View>
      <View style={[styles.hero, { backgroundColor: t.hero }]}>
        <Text style={{ color: '#c9a86a' }}>Total de este mes</Text>
        <Text style={styles.heroAmount}>{eur(total)}</Text>
        <Text style={{ color: '#e8ded2' }}>{subs.length} cargos · {eur(total * 12)} al año</Text>
      </View>
      {next ? <Card><Text style={{ color: t.muted }}>Próximo cargo</Text><Text style={[styles.name, { color: t.text }]}>{next.name} · {eur(Number(next.amount))}</Text><Text style={{ color: t.muted }}>{fmtDate(nextDate(next.day))}</Text></Card> : null}
      <Text style={[styles.section, { color: t.text }]}>Próximos cobros</Text>
      {sorted.slice(0, 4).map((x) => <Row key={x.id} item={x} />)}
      <Pressable onPress={() => setTab('Perfil')}><Card><Text style={[styles.name, { color: t.text }]}>Olimia Plus</Text><Text style={{ color: t.muted }}>Ilimitadas y avisos de subidas por 12,99 €/año.</Text></Card></Pressable>
    </View>
  );

  const Lista = () => (
    <View>
      <Text style={[styles.section, { color: t.text }]}>Mis suscripciones</Text>
      <Text style={{ color: t.muted, marginBottom: 10 }}>Toca una para editarla. Mantén pulsada para eliminarla.</Text>
      {sorted.map((x) => <Row key={x.id} item={x} />)}
      {subs.length === 0 ? <Text style={{ color: t.muted }}>Aún no hay cargos. Pulsa + para añadir el primero.</Text> : null}
    </View>
  );

  const Calendario = () => {
    const now = new Date();
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return (
      <View>
        <Text style={[styles.section, { color: t.text }]}>Calendario de cobros</Text>
        <Text style={{ color: t.muted, marginBottom: 10 }}>{now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</Text>
        <View style={styles.grid}>
          {Array.from({ length: days }, (_, i) => i + 1).map((d) => {
            const items = subs.filter((x) => Math.min(x.day, 28) === Math.min(d, 28) && x.day === d);
            return (
              <View key={d} style={[styles.day, { borderColor: t.line, backgroundColor: items.length ? t.accent : t.card }]}>
                <Text style={{ color: items.length ? '#fff' : t.text, fontWeight: '700' }}>{d}</Text>
                {items.map((x) => <Text key={x.id} style={{ color: '#fff', fontSize: 9 }}>{x.name}</Text>)}
              </View>
            );
          })}
        </View>
        {sorted.map((x) => <Row key={x.id} item={x} />)}
      </View>
    );
  };

  const Avisos = () => (
    <View>
      <Text style={[styles.section, { color: t.text }]}>Avisos</Text>
      {sorted.map((x) => {
        const d = nextDate(x.day);
        const diff = Math.round((d - new Date(new Date().toDateString())) / 86400000);
        return (
          <Card key={x.id}>
            <Text style={[styles.name, { color: t.text }]}>{diff === 0 ? 'Hoy te cobran ' : diff === 1 ? 'Mañana te cobran ' : 'En ' + diff + ' días te cobran '}{x.name}: {eur(Number(x.amount))}</Text>
            <Text style={{ color: t.muted }}>{fmtDate(d)} · aviso {remind ? 'activado' : 'desactivado'}</Text>
          </Card>
        );
      })}
      <Card><Text style={[styles.name, { color: t.text }]}>Subidas y pruebas gratuitas</Text><Text style={{ color: t.muted }}>Con Plus, Olimia te avisará de subidas de tarifa y del fin de pruebas gratuitas. Los avisos antes del cobro ya llegan como notificaciones reales a este móvil si están activados en Perfil.</Text></Card>
    </View>
  );

  const Perfil = () => (
    <View>
      <View style={{ alignItems: 'center', marginVertical: 16 }}>
        <Image source={LOGO} style={styles.logoBig} />
        <Text style={[styles.title, { color: t.text }]}>Olimia</Text>
        <Text style={{ color: t.muted }}>Plan actual: {PLANS.find((p) => p.id === plan)?.name}</Text>
      </View>
      <Text style={[styles.section, { color: t.text }]}>Planes</Text>
      {PLANS.map((p) => (
        <Pressable key={p.id} onPress={() => {
          if (p.id === 'gratis') setPlan('gratis');
          else Alert.alert('Pago en tiendas', 'Plus y Familia se activarán con el pago seguro de App Store y Google Play cuando Olimia se publique. En esta versión no se cobra nada.');
        }}>
          <Card style={plan === p.id ? { borderColor: t.accent, borderWidth: 2 } : null}>
            <Text style={[styles.name, { color: t.text }]}>{p.name} · {p.price}</Text>
            {p.features.map((f) => <Text key={f} style={{ color: t.muted }}>• {f}</Text>)}
          </Card>
        </Pressable>
      ))}
      <Text style={[styles.section, { color: t.text }]}>Apariencia</Text>
      <View style={styles.chips}>
        {[['sistema', 'Como el móvil'], ['claro', 'Claro'], ['oscuro', 'Oscuro premium']].map(([id, label]) => (
          <Pressable key={id} onPress={() => setAppearance(id)} style={[styles.chip, { borderColor: t.accent, backgroundColor: appearance === id ? t.accent : 'transparent' }]}>
            <Text style={{ color: appearance === id ? '#fff' : t.text }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[styles.section, { color: t.text }]}>Notificaciones</Text>
      <Card style={styles.row}>
        <Text style={{ flex: 1, color: t.text }}>Avisos antes del cobro</Text>
        <Switch value={remind} onValueChange={toggleRemind} />
      </Card>
      <Text style={{ color: t.muted, marginBottom: 8 }}>
        Olimia te avisa {(OFFSETS_BY_PLAN[plan] || [1]).join(', ')} día(s) antes de cada cobro, a la hora que elijas. {notifInfo}
      </Text>
      <View style={styles.chips}>
        {[8, 9, 10, 20].map((h) => (
          <Pressable key={h} onPress={() => setNotifyHour(h)} style={[styles.chip, { borderColor: t.accent, backgroundColor: notifyHour === h ? t.accent : 'transparent' }]}>
            <Text style={{ color: notifyHour === h ? '#fff' : t.text }}>{h}:00</Text>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={testNotification}>
        <Card><Text style={{ color: t.accent, fontWeight: '700' }}>Probar una notificación</Text></Card>
      </Pressable>
      <Pressable onPress={() => Alert.alert('Restablecer ejemplos', '¿Volver a los datos de ejemplo?', [
        { text: 'Cancelar', style: 'cancel' }, { text: 'Sí', onPress: () => setSubs(DEMO) },
      ])}>
        <Card><Text style={{ color: t.accent, fontWeight: '700' }}>Restablecer datos de ejemplo</Text></Card>
      </Pressable>
      <Text style={{ color: t.muted, textAlign: 'center', marginTop: 8 }}>Versión 1.0 · Tus datos se guardan solo en este dispositivo.</Text>
    </View>
  );

  const tabs = ['Inicio', 'Suscripciones', 'Calendario', 'Avisos', 'Perfil'];
  const icons = { Inicio: '⌂', Suscripciones: '▦', Calendario: '▤', Avisos: '♪', Perfil: '●' };

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content}>
        <Header />
        {tab === 'Inicio' ? <Inicio /> : tab === 'Suscripciones' ? <Lista /> : tab === 'Calendario' ? <Calendario /> : tab === 'Avisos' ? <Avisos /> : <Perfil />}
      </ScrollView>
      <View style={[styles.tabbar, { backgroundColor: t.card, borderTopColor: t.line }]}>
        {tabs.map((x) => (
          <Pressable key={x} style={styles.tab} onPress={() => setTab(x)}>
            <Text style={{ fontSize: 18, color: tab === x ? t.accent : t.muted }}>{icons[x]}</Text>
            <Text style={{ fontSize: 10, color: tab === x ? t.accent : t.muted }}>{x}</Text>
          </Pressable>
        ))}
      </View>

      <Modal visible={adding} animationType="slide">
        <View style={[styles.root, { backgroundColor: t.bg }]}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: t.text }]}>Añadir cargo</Text>
            <TextInput value={query} onChangeText={setQuery} placeholder="Buscar servicio…" placeholderTextColor={t.muted}
              style={[styles.input, { color: t.text, borderColor: t.line }]} />
            {CATALOG.filter((x) => x.name.toLowerCase().includes(query.toLowerCase())).map((x) => (
              <Pressable key={x.id} onPress={() => addSub(x)}>
                <Card style={styles.row}>
                  <View style={[styles.avatar, { backgroundColor: x.color }]}><Text style={styles.avatarText}>{x.name.slice(0, 1)}</Text></View>
                  <View style={{ flex: 1 }}><Text style={[styles.name, { color: t.text }]}>{x.name}</Text><Text style={{ color: t.muted }}>{x.category}</Text></View>
                  <Text style={{ color: t.muted }}>{eur(x.amount)}</Text>
                </Card>
              </Pressable>
            ))}
            <Pressable onPress={() => setAdding(false)}><Text style={[styles.close, { color: t.accent }]}>Cerrar</Text></Pressable>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={!!editing} animationType="slide">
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
                <Pressable style={[styles.button, { backgroundColor: t.accent }]} onPress={saveEdit}><Text style={styles.buttonText}>Guardar</Text></Pressable>
                <Pressable onPress={() => setEditing(null)}><Text style={[styles.close, { color: t.accent }]}>Cancelar</Text></Pressable>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 18, paddingTop: 54, paddingBottom: 30 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  logo: { width: 52, height: 52, borderRadius: 14 },
  logoBig: { width: 96, height: 96, borderRadius: 24, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800' },
  plus: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  plusText: { color: '#fff', fontSize: 28, lineHeight: 30 },
  hero: { borderRadius: 22, padding: 22, marginBottom: 14 },
  heroAmount: { color: '#f3d9a4', fontSize: 44, fontWeight: '800', marginVertical: 6 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  name: { fontSize: 17, fontWeight: '700' },
  amount: { fontSize: 17, fontWeight: '800' },
  section: { fontSize: 21, fontWeight: '800', marginTop: 14, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  day: { width: '13%', minHeight: 46, borderWidth: 1, borderRadius: 10, padding: 5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  input: { borderWidth: 1, borderRadius: 14, padding: 14, marginVertical: 8, fontSize: 16 },
  button: { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  close: { textAlign: 'center', fontWeight: '700', padding: 16 },
  tabbar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 8, paddingBottom: 18 },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
});
