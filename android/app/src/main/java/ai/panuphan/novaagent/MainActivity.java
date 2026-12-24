package ai.panuphan.novaagent;

import android.media.MediaPlayer;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private MediaPlayer launchChime;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Hands the launch theme over to AppTheme.NoActionBar once the system
        // splash is gone, so the branded frame does not stay behind the WebView.
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Cold starts only: rotations and resumed activities stay silent.
        if (savedInstanceState == null) {
            playLaunchChime();
        }
    }

    private void playLaunchChime() {
        // A missing raw resource returns null instead of throwing, and the
        // chime must never take the WebView down with it.
        launchChime = MediaPlayer.create(this, R.raw.nova_launch);
        if (launchChime == null) {
            return;
        }
        launchChime.setVolume(0.7f, 0.7f);
        launchChime.setOnCompletionListener(
            player -> {
                player.release();
                if (launchChime == player) {
                    launchChime = null;
                }
            }
        );
        launchChime.start();
    }

    // BridgeActivity widens this to public, so the override must match.
    @Override
    public void onDestroy() {
        if (launchChime != null) {
            launchChime.release();
            launchChime = null;
        }
        super.onDestroy();
    }
}
