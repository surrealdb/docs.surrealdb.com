(function () {
	var LINES = window.WORD_LOOKUP.passage;
	var DATA = window.WORD_LOOKUP.words;
	var WORD = /[A-Za-zÀ-ÿ]+/g;
	var passage = document.getElementById("passage");
	var result = document.getElementById("result");
	var selected = null;

	function el(tag, text, className) {
		var node = document.createElement(tag);
		if (text !== undefined) node.textContent = text;
		if (className) node.className = className;
		return node;
	}

	function highlight(body, matched) {
		var out = document.createDocumentFragment();
		var last = 0, m;
		WORD.lastIndex = 0;
		while ((m = WORD.exec(body))) {
			if (matched.indexOf(m[0].toLowerCase()) === -1) continue;
			out.appendChild(document.createTextNode(body.slice(last, m.index)));
			out.appendChild(el("mark", m[0]));
			last = m.index + m[0].length;
		}
		out.appendChild(document.createTextNode(body.slice(last)));
		return out;
	}

	function show(key, button) {
		if (selected) selected.setAttribute("aria-pressed", "false");
		selected = button;
		button.setAttribute("aria-pressed", "true");
		var d = DATA[key];
		result.textContent = "";
		result.appendChild(el("p", "fn::same_word('" + key + "')", "query"));
		result.appendChild(el("p", key, "big"));
		var roots = d.root.length ? d.root : [key];
		var r = el("p", "", "row");
		r.appendChild(el("span", d.root.length ? "Dictionary form: " : "Already a dictionary form: ", "label"));
		r.appendChild(document.createTextNode(roots.join(", ")));
		result.appendChild(r);
		var e = el("p", "", "row");
		e.appendChild(el("span", "Meaning: ", "label"));
		e.appendChild(document.createTextNode(d.english.length ? d.english.join("; ") : "no entry"));
		result.appendChild(e);
		var w = el("p", "", "row");
		d.wiktionary.forEach(function (url, i) {
			if (i) w.appendChild(document.createTextNode(" "));
			var a = el("a", "Wiktionary: " + decodeURIComponent(url.split("/wiki/")[1].split("#")[0]));
			a.href = url;
			a.target = "_blank";
			a.rel = "noopener";
			w.appendChild(a);
		});
		result.appendChild(w);
		var shown = d.lines.length;
		var head = el("p", d.total + (d.total === 1 ? " line" : " lines") + " in Faust, Part I use this word or another form of it" + (d.total > shown ? " (first " + shown + " shown)" : "") + ":", "row label");
		result.appendChild(head);
		var ul = el("ul", undefined, "lines");
		d.lines.forEach(function (l) {
			var li = el("li");
			li.appendChild(highlight(l.body, l.matched));
			li.appendChild(el("div", "line " + l.n + (l.speaker ? ", " + l.speaker : ""), "who"));
			ul.appendChild(li);
		});
		result.appendChild(ul);
	}

	LINES.forEach(function (text) {
		var div = el("div");
		var last = 0, m;
		WORD.lastIndex = 0;
		while ((m = WORD.exec(text))) {
			div.appendChild(document.createTextNode(text.slice(last, m.index)));
			var b = el("button", m[0], "word");
			b.type = "button";
			b.setAttribute("aria-pressed", "false");
			(function (key, btn) {
				btn.addEventListener("click", function () { show(key, btn); });
			})(m[0].toLowerCase(), b);
			div.appendChild(b);
			last = m.index + m[0].length;
		}
		div.appendChild(document.createTextNode(text.slice(last)));
		passage.appendChild(div);
	});
})();
