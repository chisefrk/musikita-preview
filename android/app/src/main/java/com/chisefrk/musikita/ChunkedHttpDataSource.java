package com.chisefrk.musikita;

import android.net.Uri;

import androidx.annotation.Nullable;
import androidx.media3.common.C;
import androidx.media3.datasource.DataSource;
import androidx.media3.datasource.DataSpec;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.datasource.TransferListener;

import java.io.IOException;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/* DataSource HTTP yang memecah request terbuka ExoPlayer menjadi
   potongan Range terbatas (512 KiB). URL googlevideo dari client
   ANDROID_VR menolak Range terbuka (bytes=0-) dengan 403 dan hanya
   melayani potongan terbatas — pola yang sama dipakai Metrolist/
   InnerTune dan yt-dlp. Dengan ini ExoPlayer bisa streaming langsung
   dari URL VR/VISIONOS tanpa jatuh ke unduhan blob. */
public class ChunkedHttpDataSource implements DataSource {

    private static final long CHUNK_SIZE = 512 * 1024;

    private final DefaultHttpDataSource.Factory httpFactory;
    private DataSource current;
    private DataSpec spec;
    private long position;
    private long bytesRemainingInChunk;
    private long bytesRemainingTotal;
    private boolean opened;

    public ChunkedHttpDataSource(DefaultHttpDataSource.Factory httpFactory) {
        this.httpFactory = httpFactory;
    }

    @Override
    public void addTransferListener(TransferListener transferListener) {
        // Listener diteruskan ke sub-source saat dibuat.
    }

    @Override
    public long open(DataSpec dataSpec) throws IOException {
        spec = dataSpec;
        position = dataSpec.position;
        bytesRemainingTotal = dataSpec.length;
        opened = true;
        return openChunk();
    }

    private long openChunk() throws IOException {
        long chunkLen = bytesRemainingTotal == C.LENGTH_UNSET
                ? CHUNK_SIZE
                : Math.min(CHUNK_SIZE, bytesRemainingTotal);
        DataSpec chunkSpec = new DataSpec.Builder()
                .setUri(spec.uri)
                .setPosition(position)
                .setLength(chunkLen)
                .setKey(spec.key)
                .setFlags(spec.flags)
                .setHttpRequestHeaders(spec.httpRequestHeaders)
                .build();
        current = httpFactory.createDataSource();
        long openedLen = current.open(chunkSpec);
        bytesRemainingInChunk = openedLen == C.LENGTH_UNSET ? chunkLen : openedLen;
        if (bytesRemainingTotal == C.LENGTH_UNSET) {
            // Total belum diketahui; laporkan belum diketahui ke ExoPlayer.
            return C.LENGTH_UNSET;
        }
        return bytesRemainingTotal;
    }

    @Override
    public int read(byte[] buffer, int offset, int length) throws IOException {
        if (!opened) return C.RESULT_END_OF_INPUT;
        if (length == 0) return 0;
        if (bytesRemainingInChunk == 0) {
            if (bytesRemainingTotal != C.LENGTH_UNSET && bytesRemainingTotal <= 0) {
                return C.RESULT_END_OF_INPUT;
            }
            closeCurrent();
            openChunk();
            if (bytesRemainingInChunk == 0) return C.RESULT_END_OF_INPUT;
        }
        int toRead = (int) Math.min(length, bytesRemainingInChunk);
        int read = current.read(buffer, offset, toRead);
        if (read == C.RESULT_END_OF_INPUT) {
            // Potongan habis lebih awal dari perkiraan (akhir file).
            bytesRemainingInChunk = 0;
            if (bytesRemainingTotal != C.LENGTH_UNSET) bytesRemainingTotal = 0;
            return C.RESULT_END_OF_INPUT;
        }
        position += read;
        bytesRemainingInChunk -= read;
        if (bytesRemainingTotal != C.LENGTH_UNSET) bytesRemainingTotal -= read;
        return read;
    }

    private void closeCurrent() {
        if (current != null) {
            try {
                current.close();
            } catch (IOException ignored) {
            }
            current = null;
        }
    }

    @Nullable
    @Override
    public Uri getUri() {
        return current != null ? current.getUri() : (spec != null ? spec.uri : null);
    }

    @Override
    public Map<String, List<String>> getResponseHeaders() {
        return current != null ? current.getResponseHeaders() : Collections.emptyMap();
    }

    @Override
    public void close() throws IOException {
        opened = false;
        closeCurrent();
    }

    public static class Factory implements DataSource.Factory {
        private final DefaultHttpDataSource.Factory httpFactory;

        public Factory(DefaultHttpDataSource.Factory httpFactory) {
            this.httpFactory = httpFactory;
        }

        @Override
        public DataSource createDataSource() {
            return new ChunkedHttpDataSource(httpFactory);
        }
    }
}
