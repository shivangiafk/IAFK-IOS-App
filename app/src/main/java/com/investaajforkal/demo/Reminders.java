package com.investaajforkal.demo;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import java.util.Calendar;

/** Two motivational notes a day, at 9:00 and 19:00, for as long as notifications are switched on. */
public final class Reminders {
    private static final String PREFS = "reminders";
    private static final String CHANNEL = "quotes";
    private static final int[] HOURS = { 9, 19 };
    private static final String[] QUOTES = {
        "Little by little is still the fastest way to begin.",
        "Time in the market beats timing the market.",
        "A small SIP today grows into a big goal tomorrow.",
        "Wealth is built by habit, not by luck.",
        "Patience is the quiet partner of every good investment.",
        "Invest today, so that tomorrow's you says thank you.",
        "Consistency turns ordinary amounts into extraordinary results.",
        "The best day to start was yesterday. The next best is today.",
        "Do not save what is left after spending. Spend what is left after investing.",
        "Compounding rewards those who stay.",
        "Markets move up and down. Your plan keeps moving forward.",
        "Every instalment is a vote for your future self.",
        "Discipline today, freedom tomorrow.",
        "Great portfolios are grown, not rushed.",
        "Stay calm, stay invested, stay on course.",
        "Your goals do not need big beginnings, only a beginning.",
        "A steady SIP is a long-term promise you keep to yourself.",
        "Look at your goal, not at the noise.",
        "Small steps, taken every month, cover great distances.",
        "Aaj ka nivesh, kal ki nishchintata.",
        "Start with what you have. Grow with what you do.",
        "Rich is not a number. It is the freedom to choose.",
        "The seed you plant today is the shade you rest in later.",
        "Don't watch the clock. Do what it does: keep going.",
        "A goal without a plan is only a wish. Make your plan today.",
        "Your future self is counting on today's decision.",
        "Slow and steady builds fortunes that fast and risky only borrows.",
        "Spread your investments the way you spread your hopes.",
        "Good habits, repeated, become good fortune.",
        "One instalment at a time, one goal at a time.",
        "Fear sells at the bottom. Patience buys the future.",
        "Today's small amount is tomorrow's big relief.",
        "Be the person who invested, not the person who meant to.",
        "Money works hardest for those who let it work long.",
        "You do not need to be perfect. You need to be regular.",
        "Make saving a habit before it becomes a struggle.",
        "Growth is quiet. Keep showing up.",
        "Every rupee invested is a rupee with a purpose.",
        "Dream big, start small, stay consistent.",
        "The market rewards the calm and the committed.",
        "Plan for the life you want, one month at a time.",
        "Do not wait for the perfect moment. Make the moment count.",
        "Time is the one ingredient you cannot buy back. Use it well.",
        "Your SIP does the work while you live your life.",
        "Financial freedom begins with a single decision.",
        "Review your goals, trust your plan, and keep going.",
        "Build wealth the way a tree grows: slowly, surely, strongly.",
        "Ups and downs are part of the journey, not the end of it.",
        "Invest in your dreams before someone else does.",
        "Strong savings today make brave choices tomorrow.",
        "A long view makes short storms easier to bear.",
        "What you invest in regularly, you grow reliably.",
        "Begin before you feel ready. Readiness follows action.",
        "Let your money grow so your worries can shrink.",
        "Your goals are closer than they look. Keep walking.",
        "Choose progress over perfection, every month.",
        "The habit of investing is worth more than any single return.",
        "Every great corpus began as a small first step.",
        "Stay patient with your plan and generous with your time.",
        "A calm mind and a steady SIP make a powerful pair.",
        "Think in years, act every month.",
        "Security is built quietly, one instalment after another.",
        "Your discipline is your biggest asset.",
        "Today's choices write the story of your tomorrow.",
        "Keep investing. Your best returns are earned by staying.",
        "Aaj thoda, kal bahut: the habit that builds a future."
    };

    private Reminders() { }

    public static void enable(Context context, boolean on) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("on", on).apply();
        if (on) schedule(context); else cancel(context);
    }

    public static boolean enabled(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("on", false);
    }

    private static PendingIntent intent(Context context, int slot) {
        Intent intent = new Intent(context, Receiver.class).putExtra("slot", slot);
        return PendingIntent.getBroadcast(context, 7000 + slot, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void schedule(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        for (int slot = 0; slot < HOURS.length; slot++) {
            Calendar at = Calendar.getInstance();
            at.set(Calendar.HOUR_OF_DAY, HOURS[slot]);
            at.set(Calendar.MINUTE, 0);
            at.set(Calendar.SECOND, 0);
            at.set(Calendar.MILLISECOND, 0);
            if (at.getTimeInMillis() <= System.currentTimeMillis()) at.add(Calendar.DAY_OF_YEAR, 1);
            alarms.setInexactRepeating(AlarmManager.RTC, at.getTimeInMillis(), AlarmManager.INTERVAL_DAY, intent(context, slot));
        }
    }

    public static void cancel(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        for (int slot = 0; slot < HOURS.length; slot++) alarms.cancel(intent(context, slot));
    }

    static boolean allowed(Context context) {
        if (Build.VERSION.SDK_INT >= 33
                && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        return manager != null && manager.areNotificationsEnabled();
    }

    /** One notification, tapping it opens the app. */
    static void post(Context context, String channel, String channelName, String title, String text) {
        if (!allowed(context)) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(channel, channelName, NotificationManager.IMPORTANCE_DEFAULT));
            builder = new Notification.Builder(context, channel);
        } else {
            builder = new Notification.Builder(context);
        }
        PendingIntent open = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        builder.setSmallIcon(R.mipmap.ic_launcher).setContentTitle(title).setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true);
        manager.notify((int) (System.currentTimeMillis() & 0x7fffffff), builder.build());
    }

    /**
     * Walks through every quote once, in a shuffled order, before any quote comes round again.
     * The position is kept on the phone, so closing the app or restarting changes nothing; each new round is shuffled afresh,
     * and a round never starts with the quote that ended the one before.
     */
    private static synchronized int nextQuote(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long seed = prefs.getLong("seed", 0);
        if (seed == 0) seed = System.currentTimeMillis() | 1;
        int count = prefs.getInt("count", 0);
        int round = count / QUOTES.length;
        int pick = pick(count % QUOTES.length, seed, round, QUOTES.length);
        prefs.edit().putLong("seed", seed).putInt("count", count + 1).apply();
        return pick;
    }

    /** The quote at a position in a round's shuffled order. Pure, so it can be checked on its own. */
    static int pick(int position, long seed, int round, int size) {
        return order(seed, round, size)[position];
    }

    private static int[] order(long seed, int round, int size) {
        int[] order = new int[size];
        for (int i = 0; i < size; i++) order[i] = i;
        java.util.Random random = new java.util.Random(seed * 31 + round);
        for (int i = size - 1; i > 0; i--) {
            int j = random.nextInt(i + 1);
            int swap = order[i]; order[i] = order[j]; order[j] = swap;
        }
        if (round > 0) {
            int[] before = order(seed, round - 1, size);
            if (order[0] == before[size - 1]) { int swap = order[0]; order[0] = order[1]; order[1] = swap; }
        }
        return order;
    }

    /** Fires at 9:00 and 19:00, and puts the alarms back after the phone restarts. */
    public static final class Receiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
                if (enabled(context)) schedule(context);
                return;
            }
            if (!enabled(context)) return;
            int slot = intent.getIntExtra("slot", 0);
            post(context, CHANNEL, "Daily motivation", slot == 0 ? "Good morning" : "Good evening", QUOTES[nextQuote(context)]);
        }
    }
}
