// Notificaciones locales reales de Olimia (expo-notifications).
// Se programan en el propio móvil: no necesitan servidor ni cuenta.
// Al cambiar cargos o ajustes se cancelan todas y se vuelven a programar.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// Que el aviso también se vea si Olimia está abierta en ese momento.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Días de antelación según el plan (igual que en la pantalla de planes).
export const OFFSETS_BY_PLAN = {
  gratis: [1],
  plus: [7, 3, 1],
  familia: [7, 3, 1],
};

const eur = (n) => Number(n || 0).toFixed(2).replace('.', ',') + ' €';

// Fecha de cobro de un cargo en un mes concreto (día 31 en febrero -> 28/29).
function chargeDate(year, month, day) {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(Math.max(1, day || 1), lastDay));
}

// Próximas fechas de cobro de un cargo a partir de hoy.
function upcomingCharges(day, count) {
  const now = new Date();
  const dates = [];
  let y = now.getFullYear();
  let m = now.getMonth();
  while (dates.length < count) {
    const d = chargeDate(y, m, day);
    if (d >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) dates.push(d);
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }
  return dates;
}

function dateTrigger(date) {
  const types = Notifications.SchedulableTriggerInputTypes;
  // SDK nuevos piden el tipo; en SDK antiguos basta con la fecha.
  return types && types.DATE ? { type: types.DATE, date } : { date };
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('cobros', {
    name: 'Avisos de cobro',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 100, 200],
  }).catch(() => {});
}

export async function getNotificationPermission() {
  const { status } = await Notifications.getPermissionsAsync();
  return status; // 'granted' | 'denied' | 'undetermined'
}

// Pide permiso al usuario (solo debe llamarse desde una acción suya,
// por ejemplo al activar el interruptor de avisos).
export async function requestNotificationPermission() {
  await ensureAndroidChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return 'granted';
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });
  return asked.status;
}

function reminderText(sub, daysBefore) {
  if (daysBefore === 0) return 'Hoy te cobran ' + sub.name + ': ' + eur(sub.amount);
  if (daysBefore === 1) return 'Mañana te cobran ' + sub.name + ': ' + eur(sub.amount);
  return 'En ' + daysBefore + ' días te cobran ' + sub.name + ': ' + eur(sub.amount);
}

// Cancela los avisos anteriores y programa los nuevos según cargos y ajustes.
// Devuelve { scheduled, permission } para poder informar en pantalla.
export async function syncChargeNotifications(subs, { enabled, plan, hour }) {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  if (!enabled || !subs || subs.length === 0) return { scheduled: 0, permission: null };

  const permission = await getNotificationPermission();
  if (permission !== 'granted') return { scheduled: 0, permission };
  await ensureAndroidChannel();

  const offsets = OFFSETS_BY_PLAN[plan] || OFFSETS_BY_PLAN.gratis;
  const now = new Date();
  const jobs = [];

  for (const sub of subs) {
    // Se programan los próximos 3 cobros de cada cargo; al abrir la app
    // se vuelve a sincronizar, así nunca se quedan avisos viejos.
    for (const charge of upcomingCharges(sub.day, 3)) {
      for (const daysBefore of offsets) {
        const when = new Date(charge);
        when.setDate(when.getDate() - daysBefore);
        when.setHours(hour, 0, 0, 0);
        if (when > now) jobs.push({ sub, daysBefore, when });
      }
    }
  }

  // iOS admite 64 notificaciones pendientes: se quedan las más cercanas.
  jobs.sort((a, b) => a.when - b.when);
  let scheduled = 0;
  for (const job of jobs.slice(0, 60)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Olimia',
        body: reminderText(job.sub, job.daysBefore),
        sound: true,
        data: { subId: job.sub.id, kind: 'charge-reminder' },
      },
      trigger: Platform.OS === 'android'
        ? { ...dateTrigger(job.when), channelId: 'cobros' }
        : dateTrigger(job.when),
    });
    scheduled += 1;
  }
  return { scheduled, permission };
}

// Aviso de prueba a los 5 segundos, para comprobar que llegan.
export async function sendTestNotification() {
  const permission = await requestNotificationPermission();
  if (permission !== 'granted') return permission;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Olimia',
      body: 'Así te avisará Olimia antes de cada cobro.',
      sound: true,
      data: { kind: 'test' },
    },
    trigger: dateTrigger(new Date(Date.now() + 5000)),
  });
  return 'granted';
}
