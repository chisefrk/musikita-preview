package com.chisefrk.musikita;

import android.content.Intent;
import android.net.Uri;
import android.os.Binder;
import android.os.IBinder;

import androidx.annotation.Nullable;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;

/* Layanan pemutaran Musikita: ExoPlayer + MediaSession (notifikasi &
   kontrol media sistem), berjalan sebagai foreground service supaya
   musik tetap bunyi saat app di latar — persis Metrolist. */
public class PlaybackService extends MediaSessionService {

    public class LocalBinder extends Binder {
        PlaybackService getService() {
            return PlaybackService.this;
        }
    }

    private final IBinder binder = new LocalBinder();
    private ExoPlayer player;
    private MediaSession session;
    private DefaultHttpDataSource.Factory httpFactory;

    @Override
    public void onCreate() {
        super.onCreate();
        httpFactory = new DefaultHttpDataSource.Factory()
                .setAllowCrossProtocolRedirects(true)
                .setConnectTimeoutMs(15000)
                .setReadTimeoutMs(30000);
        player = new ExoPlayer.Builder(this)
                .setMediaSourceFactory(new DefaultMediaSourceFactory(new ChunkedHttpDataSource.Factory(httpFactory)))
                .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(C.USAGE_MEDIA)
                        .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                        .build(), true)
                .setHandleAudioBecomingNoisy(true)
                .build();
        player.setWakeMode(C.WAKE_MODE_NETWORK);
        session = new MediaSession.Builder(this, player).build();
    }

    @Nullable
    @Override
    public MediaSession onGetSession(MediaSession.ControllerInfo controllerInfo) {
        return session;
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        IBinder superBinder = super.onBind(intent);
        return superBinder != null ? superBinder : binder;
    }

    public ExoPlayer getPlayer() {
        return player;
    }

    public void load(String url, String userAgent, String title, String artist, String artwork) {
        if (userAgent != null && !userAgent.isEmpty()) {
            httpFactory.setUserAgent(userAgent);
        }
        MediaMetadata.Builder meta = new MediaMetadata.Builder()
                .setTitle(title != null ? title : "")
                .setArtist(artist != null ? artist : "");
        if (artwork != null && !artwork.isEmpty()) {
            meta.setArtworkUri(Uri.parse(artwork));
        }
        MediaItem item = new MediaItem.Builder()
                .setUri(url)
                .setMediaMetadata(meta.build())
                .build();
        player.setMediaItem(item);
        player.prepare();
        player.play();
    }

    @Override
    public void onDestroy() {
        if (session != null) {
            session.release();
            session = null;
        }
        if (player != null) {
            player.release();
            player = null;
        }
        super.onDestroy();
    }
}
