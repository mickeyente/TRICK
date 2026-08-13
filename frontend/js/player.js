const players = {};
const PREVIEW_LIMIT_SECONDS = 300;
let activePlayerId = null;

function stopOtherPlayers(currentId) {
  Object.entries(players).forEach(([playerId, player]) => {
    if (playerId !== String(currentId) && player.isPlaying()) {
      player.pause();
      player.seekTo(0);
    }
  });
}

function playBeat(id, url) {
  if (!url) {
    return;
  }

  if (!players[id]) {
    players[id] = WaveSurfer.create({
      container: `#wave-${id}`,
      waveColor: "#4444441c",
      progressColor: "#6c5ce7",
      height: 46,
      barWidth: 2,
      responsive: true,
    });

    players[id].load(url);

    // Stop preview and reset at the limit.
    players[id].on("audioprocess", () => {
      if (players[id].getCurrentTime() >= PREVIEW_LIMIT_SECONDS) {
        players[id].pause();
        players[id].seekTo(0);
        if (activePlayerId === id) {
          activePlayerId = null;
        }
      }
    });
  }

  stopOtherPlayers(id);

  players[id].playPause();

  if (players[id].isPlaying()) {
    activePlayerId = id;
  } else if (activePlayerId === id) {
    activePlayerId = null;
  }
}

function proceedToWhatsApp(title, price) {
  const phoneNumber = "2349132153507"; // <-- CHANGE THIS

  const message = `Hi, I'm ready to make payment for:

Beat: ${title}
Price: ${price}

Please send your account details.`;

  const encodedMessage = encodeURIComponent(message);

  const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

  window.open(whatsappURL, "_blank");
}

window.playBeat = playBeat;
window.proceedToWhatsApp = proceedToWhatsApp;
