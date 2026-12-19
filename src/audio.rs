//! Krótkie dźwięki powiadomień, odtwarzane w osobnym wątku (rodio).

use std::fs::File;
use std::io::BufReader;
use std::path::PathBuf;
use std::sync::mpsc::{self, Sender};
use std::thread;
use std::time::Duration;

use rodio::{Decoder, OutputStream, Sink, Source};

pub struct Play {
    pub path: PathBuf,
    pub volume: f32,
}

/// Wątek audio. Nowy dźwięk przerywa poprzedni, a każdy gra najwyżej 4 sekundy.
pub fn spawn() -> Sender<Play> {
    let (tx, rx) = mpsc::channel::<Play>();
    thread::Builder::new()
        .name("glint-audio".into())
        .spawn(move || {
            // OutputStream nie jest Send – żyje tylko w tym wątku.
            let mut current: Option<(OutputStream, Sink)> = None;
            while let Ok(p) = rx.recv() {
                if let Some((_, s)) = current.take() {
                    s.stop();
                }
                // świeży strumień – odporne na zmianę urządzenia audio
                let Ok((stream, handle)) = OutputStream::try_default() else { continue };
                let Ok(sink) = Sink::try_new(&handle) else { continue };
                let Ok(file) = File::open(&p.path) else { continue };
                let Ok(dec) = Decoder::new(BufReader::new(file)) else { continue };
                sink.set_volume(p.volume.clamp(0.0, 1.0));
                sink.append(dec.take_duration(Duration::from_secs(4)).fade_in(Duration::from_millis(15)));
                current = Some((stream, sink));
            }
        })
        .expect("wątek audio");
    tx
}
