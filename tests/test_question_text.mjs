#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const input = process.argv[2];
if (!input) throw Error('Usage: node tests/test_question_text.mjs patched.user.js');
const src = fs.readFileSync(input, 'utf8').replace(/\r\n/g, '\n');
new vm.Script(src);

function extract(name) {
    const start = src.indexOf('function ' + name + '(');
    if (start < 0) throw Error('Missing ' + name);
    if (name === 'generateMarkdown') {
        const end = src.indexOf('\n/* =========================================================================\n * HTML GENERATION', start);
        if (end < 0) throw Error('Could not find end of ' + name);
        return src.slice(start, end);
    }
    const end = src.indexOf('\n}\n', start);
    if (end < 0) throw Error('Could not find end of ' + name);
    return src.slice(start, end + 3);
}

class TextNode {
    constructor(value) { this.nodeType = 3; this.nodeValue = value; this.parentNode = null; }
    cloneNode() { return new TextNode(this.nodeValue); }
}
class Element {
    constructor(tagName, children = [], className = '', attributes = {}) {
        this.nodeType = 1;
        this.tagName = tagName.toUpperCase();
        this.childNodes = children;
        this.className = className;
        this.attributes = attributes;
        this.parentNode = null;
        this.childNodes.forEach(child => { child.parentNode = this; });
    }
    cloneNode() {
        return new Element(this.tagName, this.childNodes.map(child => child.cloneNode()), this.className, { ...this.attributes });
    }
    getAttribute(name) { return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null; }
    remove() {
        if (this.parentNode) this.parentNode.childNodes = this.parentNode.childNodes.filter(node => node !== this);
    }
    matches(selector) {
        return selector.split(',').some(raw => {
            const item = raw.trim();
            if (item === 'button') return this.tagName === 'BUTTON';
            if (item === '[role="button"]' || item === "[role='button']") return this.getAttribute('role') === 'button';
            if (item === '[role="toolbar"]' || item === "[role='toolbar']") return this.getAttribute('role') === 'toolbar';
            return false;
        });
    }
    querySelectorAll(selector) {
        const found = [];
        const walk = node => {
            for (const child of node.childNodes || []) {
                if (child.nodeType !== 1) continue;
                if (child.matches(selector)) found.push(child);
                walk(child);
            }
        };
        walk(this);
        return found;
    }
    querySelector(selector) {
        if (selector !== '.user-bubble-text') return null;
        const walk = node => {
            for (const child of node.childNodes || []) {
                if (child.nodeType !== 1) continue;
                if (child.className.split(/\s+/).includes('user-bubble-text')) return child;
                const nested = walk(child);
                if (nested) return nested;
            }
            return null;
        };
        return walk(this);
    }
}
const text = value => new TextNode(value);
const el = (tag, children = [], className = '', attributes = {}) => new Element(tag, children, className, attributes);
const userBubble = (question, controlLabel, control = 'button') => el('DIV', [
    el('DIV', [text(question)], 'user-bubble-text'),
    control === 'button'
        ? el('BUTTON', [text(controlLabel)], 'user-bubble-toggle')
        : el('SPAN', [text(controlLabel)], 'user-bubble-toggle', { role: control })
], 'user-bubble');

let bubbles = [];
const context = {
    Array, Set, Date, URLSearchParams,
    __ABX: { convs: {} },
    location: { search: '' },
    document: { querySelectorAll: () => bubbles },
    formatDate: () => 'test date',
    getCurrentChatURL: () => '',
    CONFIG: { INCLUDE_RESOURCES: 'none' },
    abxMarkdownWithShopping: value => value
};
vm.createContext(context);
for (const name of [
    'abxReadQuestionText', 'extractDomQuestions', 'abxNormQuestion',
    'abxRelevantConversations', 'abxLiveCtx', 'escapeForMarkdownQuote', 'generateMarkdown'
]) vm.runInContext(extract(name), context);

let passed = 0;
function check(name, fn) {
    fn();
    passed++;
    console.log('PASS ' + name);
}
const prompt = 'Explain the batch file:\n\n```\n@echo off\n\techo hello\n    npm update -g\n\n```\nThe literal phrase Show less belongs to my question.';

check('raw multiline text and indentation survive; UI button is excluded', () => {
    const bubble = userBubble(prompt, 'Show less');
    assert.equal(context.abxReadQuestionText(bubble), prompt);
});
check('collapsed and expanded UI labels produce identical question text', () => {
    assert.equal(context.abxReadQuestionText(userBubble(prompt, 'Show more')),
        context.abxReadQuestionText(userBubble(prompt, 'Show less')));
});
check('user-authored trailing Show more / Show less phrases are retained', () => {
    assert.equal(context.abxReadQuestionText(userBubble('Please explain Show more and Show less', 'Show less')),
        'Please explain Show more and Show less');
    assert.equal(context.abxNormQuestion('Please explain Show more'), 'Please explain Show more');
});
check('fallback structurally removes role=button control when text container is absent', () => {
    const bubble = el('DIV', [text('Before\n'), el('SPAN', [text('Show less')], 'toggle', { role: 'button' }), text('After')], 'user-bubble');
    assert.equal(context.abxReadQuestionText(bubble), 'Before\nAfter');
});
check('toolbar controls are also excluded from fallback content', () => {
    const bubble = el('DIV', [text('Question'), el('DIV', [text('toolbar')], '', { role: 'toolbar' })], 'user-bubble');
    assert.equal(context.abxReadQuestionText(bubble), 'Question');
});
check('clone-based extraction does not mutate Brave DOM', () => {
    const bubble = userBubble(prompt, 'Show less');
    context.abxReadQuestionText(bubble);
    assert.equal(bubble.childNodes.length, 2);
    assert.equal(bubble.childNodes[1].childNodes[0].nodeValue, 'Show less');
});
check('BR elements become line breaks and CRLF is normalized without losing tabs', () => {
    const bubble = el('SPAN', [text('first\r\n'), el('BR'), text('\tsecond')]);
    assert.equal(context.abxReadQuestionText(bubble), 'first\n\n\tsecond');
});
check('block element boundaries become text line breaks', () => {
    const bubble = el('SECTION', [el('DIV', [text('first')]), el('DIV', [text('second')])]);
    assert.equal(context.abxReadQuestionText(bubble), 'first\nsecond\n');
});
check('DOM extraction exports raw text while live conversation keys stay normalized', () => {
    bubbles = [userBubble(prompt, 'Show less')];
    const raw = context.extractDomQuestions()[0];
    assert.equal(raw, prompt);
    assert.equal(context.abxNormQuestion(raw), prompt.replace(/\s+/g, ' ').trim());
    const expectedKey = 'live:' + context.abxNormQuestion(raw);
    assert.equal(context.abxLiveCtx().convId, expectedKey);
});
check('multiline question matches the normalized live conversation bucket', () => {
    bubbles = [userBubble(prompt, 'Show less')];
    const conv = { turns: [] };
    context.__ABX.convs = { ['live:' + context.abxNormQuestion(prompt)]: conv };
    context.location.search = '';
    assert.equal(context.abxRelevantConversations()[0], conv);
});
check('Markdown source contains separate quoted lines, indentation, and escaped fences', () => {
    const raw = context.abxReadQuestionText(userBubble(prompt, 'Show less'));
    const md = context.generateMarkdown('Test', [{ type: 'user', content: raw }], 'api', '');
    assert.ok(md.includes('> Explain the batch file:\n>\n'));
    assert.ok(md.includes('>     npm update -g\n'));
    const escapedFence = '> ' + '\\' + '`' + '\\' + '`' + '\\' + '`';
    assert.ok(md.includes(escapedFence));
    assert.ok(md.includes('literal phrase Show less belongs to my question.'));
    assert.ok(!md.includes('> Show less\n'));
});

console.log(`${passed} passed, 0 failed. Offline synthetic DOM/Markdown checks; live Brave and PDF rendering are owner-reported separately.`);
