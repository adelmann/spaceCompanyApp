// Spielt die Musikstücke im Wechsel, endlos
var GameMusic = (function(){
	var tracks = ['music/epics_c64.ogg', 'music/freddie_swamp.ogg'];
	var current = 0;
	var wanted = false;
	var audio = new Audio(tracks[current]);

	audio.addEventListener('ended', function(){
		current = (current + 1) % tracks.length;
		audio.src = tracks[current];
		if(wanted) play();
	});

	function play(){
		wanted = true;
		// Wird direkt danach pausiert, bricht der Browser play() ab; das ist kein Fehler
		audio.play().catch(function(){});
	}

	function pause(){
		wanted = false;
		audio.pause();
	}

	return {play: play, pause: pause, audio: audio};
}());
