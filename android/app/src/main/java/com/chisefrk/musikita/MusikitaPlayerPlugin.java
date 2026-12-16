package com.chisefrk.musikita;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* Jembatan JS <-> ExoPlayer. JS me-resolve URL googlevideo (InnerTube),
   plugin ini yang memutarnya dengan UA yang benar lewat PlaybackService. */
@CapacitorPlugin(name = "MusikitaPlayer")
public class MusikitaPlayerPlugin extends Plugin {

    private PlaybackService service;
    private boolean bound = false;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Runnable pendingLoad;
    private boolean tickerRunning = false;

    private final Runnable ticker = new Runnable() {
        @Override
        public void run() {
            if (!tickerRunning) return;
            ExoPlayer p = player();
            if (p != null) {
                JSObject data = new JSObject();
                data.put("posMs", p.getCurrentPosition());
                long dur = p.getDuration();
                data.put("durMs", dur > 0 ? dur : 0);
                data.put("bufferedMs", p.getBufferedPosition());
                data.put("isPlaying", p.isPlaying());
                data.put("buffering", p.getPlaybackState() == Player.STATE_BUFFERING);
                notifyListeners("position", data);
            }
            main.postDelayed(this, 500);
        }
    };

    private final Player.Listener listener = new Player.Listener() {
        @Override
        public void onPlaybackStateChanged(int state) {
            if (state == Player.STATE_ENDED) {
                JSObject data = new JSObject();
                notifyListeners("ended", data);
            }
            emitState();
        }

        @Override
        public void onIsPlayingChanged(boolean isPlaying) {
            emitState();
        }

        @Override
        public void onPlayerError(PlaybackException error) {
            JSObject data = new JSObject();
            data.put("code", error.errorCode);
            String msg = error.getMessage() != null ? error.getMessage() : "playback error";
            Throwable cause = error.getCause();
            while (cause != null) {
                if (cause instanceof androidx.media3.datasource.HttpDataSource.InvalidResponseCodeException) {
                    int rc = ((androidx.media3.datasource.HttpDataSource.InvalidResponseCodeException) cause).responseCode;
                    msg = msg + " HTTP " + rc;
                    data.put("httpCode", rc);
                    break;
                }
                cause = cause.getCause();
            }
            data.put("message", msg);
            notifyListeners("error", data);
        }
    };

    private void emitState() {
        ExoPlayer p = player();
        if (p == null) return;
        JSObject data = new JSObject();
        data.put("isPlaying", p.isPlaying());
        data.put("buffering", p.getPlaybackState() == Player.STATE_BUFFERING);
        data.put("state", p.getPlaybackState());
        notifyListeners("state", data);
    }

    private ExoPlayer player() {
        return service != null ? service.getPlayer() : null;
    }

    private final ServiceConnection connection = new ServiceConnection() {
        @Override
        public void onServiceConnected(ComponentName name, IBinder binder) {
            service = ((PlaybackService.LocalBinder) binder).getService();
            ExoPlayer p = player();
            if (p != null) p.addListener(listener);
            startTicker();
            if (pendingLoad != null) {
                Runnable r = pendingLoad;
                pendingLoad = null;
                r.run();
            }
        }

        @Override
        public void onServiceDisconnected(ComponentName name) {
            service = null;
        }
    };

    private void ensureService() {
        if (service != null) return;
        Context ctx = getContext();
        Intent intent = new Intent(ctx, PlaybackService.class);
        ctx.startService(intent);
        ctx.bindService(intent, connection, Context.BIND_AUTO_CREATE);
        bound = true;
    }

    private void startTicker() {
        if (tickerRunning) return;
        tickerRunning = true;
        main.post(ticker);
    }

    @PluginMethod
    public void load(PluginCall call) {
        String url = call.getString("url");
        String ua = call.getString("ua", "");
        String title = call.getString("title", "");
        String artist = call.getString("artist", "");
        String artwork = call.getString("artwork", "");
        if (url == null || url.isEmpty()) {
            call.reject("url kosong");
            return;
        }
        main.post(() -> {
            ensureService();
            Runnable doLoad = () -> {
                if (service != null) service.load(url, ua, title, artist, artwork);
            };
            if (service != null) doLoad.run();
            else pendingLoad = doLoad;
            call.resolve();
        });
    }

    @PluginMethod
    public void play(PluginCall call) {
        main.post(() -> {
            ExoPlayer p = player();
            if (p != null) p.play();
            call.resolve();
        });
    }

    @PluginMethod
    public void pause(PluginCall call) {
        main.post(() -> {
            ExoPlayer p = player();
            if (p != null) p.pause();
            call.resolve();
        });
    }

    @PluginMethod
    public void seekTo(PluginCall call) {
        long ms = call.getLong("ms", 0L);
        main.post(() -> {
            ExoPlayer p = player();
            if (p != null) p.seekTo(ms);
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            ExoPlayer p = player();
            if (p != null) {
                p.stop();
                p.clearMediaItems();
            }
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        tickerRunning = false;
        main.removeCallbacks(ticker);
        if (bound) {
            try {
                getContext().unbindService(connection);
            } catch (Exception ignored) {
            }
            bound = false;
        }
        super.handleOnDestroy();
    }
}
