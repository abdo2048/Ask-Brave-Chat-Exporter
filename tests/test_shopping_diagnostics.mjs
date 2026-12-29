#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node test_shopping_diagnostics.mjs local-build.js');
  process.exit(1);
}
const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
new vm.Script(src, { filename: file });
const formatsPos = src.indexOf('<div class="export-dialog-formats">');
const pdfStylePos = src.indexOf('<div id="pdf-profile-group"');
const htmlPrintPos = src.indexOf('<div id="html-print-options"');
assert.ok(formatsPos >= 0 && pdfStylePos > formatsPos && htmlPrintPos > pdfStylePos,
  'PDF style choices appear directly after formats and before HTML print settings');
assert.match(src, /scrollPdfStyleIntoView/,
  'selecting PDF smoothly reveals its style choices when they are outside the scroll pane');
assert.match(src, /scrollbar-gutter: stable/,
  'the export menu reserves a stable scrollbar gutter');
assert.match(src, /No shopping results captured for this conversation\./,
  'the dialog gives a local, concise explanation when no matching shopping data was captured');
assert.match(src, /For Ctrl\+P from the downloaded HTML only—not its screen view or PDF/,
  'HTML print help clearly distinguishes downloaded-HTML printing from screen view and direct PDF');

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const asyncMarker = 'async function ' + name + '(';
  const starts = [src.indexOf(marker), src.indexOf(asyncMarker)].filter(index => index >= 0);
  const start = starts.length ? Math.min(...starts) : -1;
  if (start < 0) throw new Error('Missing function ' + name);
  const end = src.indexOf('\n}\n', start);
  if (end < 0) throw new Error('Could not find end of ' + name);
  return src.slice(start, end + 3);
}

function extractRegion(startMarker, endMarker, label) {
  const start = src.indexOf(startMarker);
  const end = start < 0 ? -1 : src.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error('Could not locate source region ' + label);
  return src.slice(start, end).trimEnd();
}

function extractFetchWrapper() {
  // The page-realm bridge splits response handling from the fetch wrapper.
  // Extract the production helper/wrapper region rather than duplicating
  // shopping request/response logic inside this regression.
  const start = src.indexOf('const __ABX_ORIGINAL_PAGE_FETCH = __ABX_PAGE_WINDOW.fetch;');
  if (start < 0) throw new Error('Missing page-realm passive fetch bridge');
  const end = src.indexOf('\\ntry {\\n    const __abxPageFetchWrapper = abxExportToPage(__abxFetchWrapper);', start);
  if (end < 0) throw new Error('Could not find end of page-realm passive fetch bridge');
  return src.slice(start, end).trimEnd();
}

function extractXhrWrapper() {
  return extractRegion('/* --- XHR backup --- */', '\nfunction abxParseStream(text, ctx) {', 'XHR wrapper');
}

function makeContext() {
  const pageLocation = {
    href: 'https://search.brave.com/ask?conversation=conv-a',
    origin: 'https://search.brave.com',
    search: '?conversation=conv-a'
  };
  const context = {
    console,
    Date,
    URL,
    URLSearchParams,
    Response,
    Headers,
    TextDecoder,
    setTimeout,
    clearTimeout,
    __ABX: { convs: {}, lastSeenAt: null, chunks: 0 },
    window: { location: pageLocation },
    location: pageLocation,
    navigator: { clipboard: {} },
    document: null
  };
  vm.createContext(context);
  vm.runInContext(`
    var __ABX_SHOPPING_CAPTURE = {
      bySignature: new Map(), byQuery: new Map(), orphans: new Map(), seen: new Set(), inflight: new Set()
    };
    var __ABX_LAST_EXPORT_DIAGNOSTICS = null;
    var __ABX_NATIVE_CLIPBOARD_WRITE_TEXT = null;
    var __ABX_PAGE_WINDOW = {
      fetch: function () { return globalThis.origFetch.apply(null, arguments); },
      Headers: Headers,
      Response: Response
    };
    var __ABX_BRIDGE_DIAG = { streamResponses: 0, completedStreams: 0 };
    function abxPublishBridgeDiagnostics() {}
    function abxExportToPage(fn) { return fn; }
    var CONFIG = { SCRIPT_VERSION: '1.5.13', INCLUDE_RESOURCES: 'cited', SHOPPING_IN_PRINT_KEY: 'abx_shopping_in_print_v1' };
  `, context);
  return context;
}

const captureNames = [
  'abxNormQuestion', 'abxAnswerKey', 'abxRelevantConversations', 'abxVisibleCandidates',
  'abxMatchVisibleAnswer', 'abxShoppingCandidateSignature', 'abxMatchVisibleShopping',
  'abxRawOffsetForKeyOffset', 'abxProjectShoppingBlocks',
  'abxShoppingQueryKey', 'abxShoppingCorrelationKey', 'abxShoppingAddRef', 'abxShoppingRemoveRef',
  'abxShoppingRefMatchesRequest', 'abxShoppingForgetOrphan', 'abxShoppingSetResults',
  'abxShoppingTryAttachOrphan', 'abxAddShoppingPlaceholder', 'abxShoppingStoreOrphan',
  'abxAttachShoppingResults', 'abxIsRunToolEndpoint', 'abxReadFetchRequestBody',
  'abxParseShoppingRequestInfo', 'abxCaptureRunToolResponse', 'abxBeginRunToolRequest',
  'abxFinishRunToolRequest', 'abxWaitWithTimeout', 'abxWaitForShoppingRunTools',
  'abxConv', 'abxTurn', 'abxHandleEvent', 'abxBuildVisibleConversation',
  'abxShoppingHttpUrl', 'abxShoppingText', 'abxEscapeShoppingMarkdown', 'abxShoppingMarkdownLink',
  'abxShoppingOfferLabel', 'abxShoppingPriceKey', 'abxShoppingUrlKey',
  'abxShoppingHasWww', 'abxShoppingIsGenericListingUrl', 'abxShoppingChooseProductUrl',
  'abxShoppingDeduplicateResults', 'abxShoppingOfferIdentityKey', 'abxShoppingDeduplicateOffers',
  'abxShoppingOtherOfferGroups', 'abxShoppingDomainInfo', 'abxShoppingPrimaryPrice', 'abxShoppingPrepareItem',
  'loadShoppingInPrint', 'saveShoppingInPrint',
  'abxRenderShoppingMarkdown', 'abxRenderShoppingHTML', 'abxInsertShoppingBlocks', 'abxMarkdownWithShopping',
  'abxHtmlMarkdownWithShopping',
  'abxSafeDiagnosticMode', 'abxSafeDiagnosticProfile', 'abxSafeDiagnosticCount',
  'abxEmptyDiagnosticCounts', 'abxBeginExportDiagnostics', 'abxUpdateExportDiagnostics',
  'abxFinishExportDiagnostics', 'abxBuildDiagnosticsReport', 'abxReadDiagnosticsSelection',
  'abxCopyDiagnosticsReport', 'showDiagnosticsPreview'
];

const results = [
  {
    title: 'Studio Headphones',
    url: 'https://shop-us.example.test/product/one',
    description: 'A neutral synthetic item.',
    rating: { ratingValue: 4.9, reviewCount: 42 },
    meta_url: { hostname: 'shop-us.example.test' },
    product: {
      price: 99,
      offers: [
        { price: '99.00', priceCurrency: 'USD', url: 'https://shop-us.example.test/offer/one' }
      ]
    }
  },
  {
    title: 'Studio Headphones',
    url: 'https://shop-eu.example.test/product/one',
    meta_url: { hostname: 'shop-eu.example.test' },
    product: {
      price: 89,
      offers: [
        { price: '89.00', priceCurrency: 'EUR', url: 'https://shop-eu.example.test/offer/one' },
        { price: '89.00', priceCurrency: 'EUR', url: 'https://shop-eu.example.test/offer/one' },
        { price: '85.00', priceCurrency: 'EUR', url: 'https://shop-eu.example.test/offer/one' },
        { price: '85.00', priceCurrency: 'GBP', url: 'https://shop-eu.example.test/offer/one' },
        { price: '75.00', priceCurrency: 'EUR', url: 'https://shop-eu.example.test/offer/two' },
        { price: '70.00', priceCurrency: 'EUR', url: 'https://shop-eu.example.test/offer/two' },
        { price: '75.00', priceCurrency: 'EUR', url: 'https://shop-eu.example.test/offer/two' }
      ]
    }
  },
  {
    title: 'Replacement Cable! (2026)',
    url: 'https://accessories.example.test/cable',
    meta_url: { hostname: 'accessories.example.test' },
    product: {
      price: 15,
      offers: [
        { price: '15.00', priceCurrency: 'GBP', url: 'https://accessories.example.test/offer/cable' }
      ]
    }
  },
  {
    title: 'Exact duplicate should not render',
    url: 'https://shop-us.example.test/product/one',
    meta_url: { hostname: 'shop-us.example.test' },
    product: { price: 1, offers: [{ price: '1.00', priceCurrency: 'USD', url: 'https://shop-us.example.test/offer/duplicate' }] }
  },
  {
    title: 'Studio Headphones (www alias record)',
    url: 'https://www.shop-us.example.test/product/one',
    meta_url: { hostname: 'www.shop-us.example.test' },
    product: {
      price: 99,
      offers: [{ price: '99.00', priceCurrency: 'USD', url: 'https://www.shop-us.example.test/offer/one' }]
    }
  },
  {
    title: 'Apple Accessory One',
    url: 'https://apple.example.test/shop/accessories/all/only-at-apple',
    meta_url: { hostname: 'apple.example.test' },
    product: {
      url: 'https://www.apple.example.test/shop/product/ABC123/accessory-one',
      price: 29,
      offers: [{ price: '29.00', priceCurrency: 'USD', url: 'https://www.apple.example.test/shop/product/ABC123/accessory-one' }]
    }
  },
  {
    title: 'Apple Accessory Two',
    url: 'https://apple.example.test/shop/accessories/all/only-at-apple',
    meta_url: { hostname: 'apple.example.test' },
    product: {
      url: 'https://www.apple.example.test/shop/product/XYZ456/accessory-two',
      price: 39,
      offers: [{ price: '39.00', priceCurrency: 'USD', url: 'https://www.apple.example.test/shop/product/XYZ456/accessory-two' }]
    }
  },
  {
    title: 'Open-box Headphones',
    url: 'https://www.bestbuy.example.test/product/headphones/sku123/openbox?condition=open-box',
    meta_url: { hostname: 'bestbuy.example.test' },
    product: {
      url: 'https://www.bestbuy.example.test/product/headphones',
      price: 89,
      offers: [{ price: '89.00', priceCurrency: 'USD', url: 'https://www.bestbuy.example.test/product/headphones/sku123/openbox?condition=open-box' }]
    }
  }
];
const secondResults = [
  {
    title: 'USB-C Travel Case',
    url: 'https://travel.example.test/case',
    meta_url: { hostname: 'travel.example.test' },
    product: { price: 22, offers: [{ price: '22.00', priceCurrency: 'CAD', url: 'https://travel.example.test/offer/case' }] }
  }
];

const ctx = makeContext();
for (const name of captureNames) vm.runInContext(extractFunction(name), ctx, { filename: 'extract:' + name });
const offerPrice = ctx.abxShoppingPrepareItem({
  title: 'Card-price fixture', url: 'https://card.example.test/product',
  product: { price: '999.00', offers: [{ price: '19.99', priceCurrency: 'USD', url: 'https://card.example.test/offer' }] }
}, 0);
assert.equal(offerPrice.price, 'US$19.99', 'display uses the offer card price/currency rather than an unmatched raw product.price');
const noCurrencyPrice = ctx.abxShoppingPrepareItem({ title: 'Unpriced fixture', product: { price: '999.00' } }, 0);
assert.equal(noCurrencyPrice.price, '', 'a bare product.price without an offer currency is omitted');
const genericProductUrl = ctx.abxShoppingPrepareItem({
  title: 'Category-route fixture',
  url: 'https://apple.example.test/shop/accessories/all/only-at-apple',
  product: { url: 'https://www.apple.example.test/shop/product/ABC123/accessory-one' }
}, 0);
assert.equal(genericProductUrl.productUrl, 'https://www.apple.example.test/shop/product/ABC123/accessory-one',
  'a specific product.url replaces a generic category/listing item.url');
const crossHostProductUrl = ctx.abxShoppingPrepareItem({
  title: 'Cross-host product fixture',
  url: 'https://apple.example.test/shop/accessories/all/only-at-apple',
  product: { url: 'https://store.example.test/product/ABC123' }
}, 0);
assert.equal(crossHostProductUrl.productUrl, 'https://store.example.test/product/ABC123',
  'a specific product.url remains preferred when the source reports a separate product host');
const specificItemUrl = ctx.abxShoppingPrepareItem({
  title: 'Open-box fixture',
  url: 'https://www.bestbuy.example.test/product/headphones/sku123/openbox?condition=open-box',
  product: { url: 'https://www.bestbuy.example.test/product/headphones' }
}, 0);
assert.equal(specificItemUrl.productUrl, 'https://www.bestbuy.example.test/product/headphones/sku123/openbox?condition=open-box',
  'a more-specific SKU/open-box item.url is retained over product.url');
const exactDuplicateProbe = ctx.abxShoppingDeduplicateResults([
  { title: 'first exact URL', url: 'https://shop.example.test/product/a' },
  { title: 'later exact duplicate', url: 'https://shop.example.test/product/a' }
]);
assert.deepEqual(Array.from(exactDuplicateProbe, item => item.title), ['first exact URL'],
  'an exact emitted-URL duplicate keeps the first result');
const urlAliasProbe = ctx.abxShoppingDeduplicateResults([
  { title: 'first no-www record', url: 'https://shop.example.test/product/a' },
  { title: 'exact no-www duplicate', url: 'https://shop.example.test/product/a' },
  { title: 'www alias winner', url: 'https://www.shop.example.test/product/a' },
  { title: 'different path stays', url: 'https://shop.example.test/product/a/sku2' },
  { title: 'different query stays', url: 'https://shop.example.test/product/a?variant=blue' }
]);
assert.deepEqual(Array.from(urlAliasProbe, item => item.title), [
  'www alias winner', 'different path stays', 'different query stays'
], 'www aliases prefer the www record without collapsing meaningful path/query differences');
const offerDedupProbe = ctx.abxShoppingPrepareItem({
  title: 'Nested offer fixture', url: 'https://offers.example.test/product',
  product: { price: 10, offers: [
    { price: '10.00', priceCurrency: 'USD', url: 'https://offers.example.test/primary' },
    { price: '10.00', priceCurrency: 'USD', url: 'https://offers.example.test/primary' },
    { price: '12.00', priceCurrency: 'USD', url: 'https://offers.example.test/primary' },
    { price: '12.00', priceCurrency: 'USD', url: 'https://offers.example.test/alternate' },
    { price: '12.00', priceCurrency: 'USD', url: 'https://offers.example.test/alternate' },
    { price: '11.00', priceCurrency: 'EUR', url: 'https://offers.example.test/alternate' }
  ] }
}, 0);
assert.equal(offerDedupProbe.otherOffers.length, 2,
  'secondary prices at the primary destination are hidden, exact alternate URL/price/currency duplicates collapse, and distinct alternate values remain');
assert.equal(ctx.abxShoppingOtherOfferGroups(offerDedupProbe)[0].sameDestination, true,
  'distinct values at one alternate destination are grouped as Brave-reported prices, not separate verified live offers');
assert.equal(ctx.loadShoppingInPrint(), false, 'downloaded HTML shopping is opt-in for print by default');
vm.runInContext(extractRegion('function generateMarkdown(title, conversation, usedMode, chatUrl) {', '\n/* =========================================================================\n * HTML GENERATION', 'generateMarkdown'), ctx, { filename: 'extract:generateMarkdown' });
vm.runInContext(extractRegion('function buildPrintCSS(userFs, pdfMode) {', '\n/* --- User font overrides.', 'buildPrintCSS'), ctx, { filename: 'extract:buildPrintCSS' });
vm.runInContext(extractRegion('function generateHTML(title, conversation, usedMode, sourcesInPrint, options) {', '\nfunction generateTOCHTML(conversation) {', 'generateHTML'), ctx, { filename: 'extract:generateHTML' });
ctx.extractDomQuestions = () => ['Synthetic shopping question'];
ctx.copyAIAnswers = async () => {
  const answers = ['Intro paragraph.\n\nMiddle paragraph. Inline Device\n\n## Best for Open-Ear / Value: Synthetic Headphones\n\nFinal paragraph.'];
  answers.abxCopied = [true];
  return answers;
};
ctx.abxRefreshLiveCtx = () => {};
ctx.formatDate = () => 'Synthetic date';
ctx.escapeForMarkdownQuote = text => String(text);
ctx.getCurrentChatURL = () => '';
ctx.loadPdfProfile = () => 'reading';
ctx.loadFontSettings = () => ({});
ctx.buildFontOverridesCSS = () => '';
ctx.generateTOCHTML = () => '';
ctx.generatePrintedContentsHTML = () => '';
ctx.wrapHeadingTablePairs = html => html;
ctx.wrapCodeBlockPairs = html => html;
ctx.abxResetSlugs = () => { ctx.__abxTocHeadings = []; };
ctx.abxHtmlToText = html => String(html).replace(/<[^>]*>/g, '');
ctx.abxSlug = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-');
ctx.abxUniqueSlug = text => ctx.abxSlug(text);
ctx.renderCitationsHTML = () => '<div class="citations-block">Cited source</div>';
ctx.escapeHtml = value => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
ctx.alert = () => {};
ctx.__abxCurMsgIdx = -1;
ctx.__abxTocHeadings = [];

// Load the same locally pinned Marked test asset used by the existing browser suite.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const markedPath = process.env.ABX_MARKED_ASSET || path.join(__dirname, 'vendor', 'marked.min.js');
if (!fs.existsSync(markedPath)) throw new Error('Missing Marked test asset: ' + markedPath);
vm.runInContext(fs.readFileSync(markedPath, 'utf8'), ctx, { filename: markedPath });

// Observe a realistic event sequence: two shopping augmentations between prose segments.
const convId = 'conv-a';
const eventCtx = { convId, index: 0 };
const firstPart = 'Intro paragraph.\n\n';
const middlePart = 'Middle paragraph. ';
const inlineEntityText = 'Inline Device';
const afterEntity = '\n\n';
ctx.abxHandleEvent({ type: 'user', query: 'Synthetic shopping question' }, eventCtx);
ctx.abxHandleEvent({ type: 'text_delta', delta: firstPart }, eventCtx);
ctx.abxHandleEvent({
  type: 'augment_with_shopping',
  query: 'Synthetic regional headphones',
  tool_use: { id: 'tool-a', signed_params: { conversation: convId, q: 'Synthetic regional headphones', sig: 'sig-a', nonce: 'nonce-a' } }
}, eventCtx);
ctx.abxHandleEvent({ type: 'text_delta', delta: middlePart }, eventCtx);
ctx.abxHandleEvent({ type: 'inline_entity', name: inlineEntityText }, eventCtx);
ctx.abxHandleEvent({ type: 'text_delta', delta: afterEntity }, eventCtx);
ctx.abxHandleEvent({
  type: 'augment_with_shopping',
  query: 'Synthetic travel accessories',
  tool_use: { id: 'tool-b', signed_params: { conversation: convId, q: 'Synthetic travel accessories', sig: 'sig-b', nonce: 'nonce-b' } }
}, eventCtx);
ctx.abxHandleEvent({ type: 'text_delta', delta: '## Best for Open-Ear / Value: Synthetic Headphones\n\nFinal paragraph.' }, eventCtx);
ctx.abxHandleEvent({ type: 'augment_with_inline_citation', url: 'https://source.example.test/article', title: 'Synthetic source' }, eventCtx);

const turn = ctx.__ABX.convs[convId].turns[0];
ctx.abxHandleEvent({
  type: 'augment_with_shopping', query: 'Synthetic regional headphones',
  tool_use: { id: 'tool-a', signed_params: { conversation: convId, q: 'Synthetic regional headphones', sig: 'sig-a', nonce: 'nonce-a' } }
}, eventCtx);
assert.equal(turn.shoppingBlocks.length, 2, 'replayed identical events do not duplicate a block');
assert.equal(turn.shoppingBlocks[0].offset, firstPart.length, 'first block records its answer character position');
assert.equal(turn.shoppingBlocks[1].offset, firstPart.length + middlePart.length + inlineEntityText.length + afterEntity.length, 'second block follows prose and inline-entity text');
assert.equal(turn.answerMd, firstPart + middlePart + inlineEntityText + afterEntity + '## Best for Open-Ear / Value: Synthetic Headphones\n\nFinal paragraph.');
const leadingProjection = ctx.abxProjectShoppingBlocks(' \n' + turn.answerMd, turn.answerMd, [
  { query: 'trimmed', offset: 2 + firstPart.length, results: [] }
]);
assert.equal(leadingProjection[0].offset, firstPart.trimEnd().length, 'leading trim maps the block to the same prose boundary');

// Exercise the actual fetch wrapper with the observed Brave payload shape; it passes the call through unchanged.
const requestInfo = {
  type: 'tool_use',
  id: 'augment_with_shopping',
  name: 'augment_with_shopping',
  arguments: { q: 'Synthetic regional headphones', terminal: true },
  signed_params: { conversation: convId, index: 0, q: 'Synthetic regional headphones', sig: 'sig-a', nonce: 'nonce-a' }
};
const requestBody = JSON.stringify(requestInfo);
const endpoint = 'https://search.brave.com/api/tap/v1/run_tool?live_conversation=conv-a&symmetric_key=synthetic-secret';
const responseData = {
  data: [{
    type: 'augment_with_shopping',
    query: 'Synthetic regional headphones',
    signature: 'synthetic-response-signature-a',
    tool_use: { id: 'tool-a' },
    service_response: { type: 'shopping', provider: 'synthetic', results }
  }]
};
const calls = [];
ctx.origFetch = (input, init) => {
  calls.push({ input, init });
  return Promise.resolve(new Response(JSON.stringify(responseData), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  }));
};
vm.runInContext(extractFetchWrapper(), ctx, { filename: 'extract:fetch-wrapper' });
const init = { method: 'POST', body: requestBody };
const pageResponse = await ctx.__abxFetchWrapper(endpoint, init);
await ctx.abxWaitForShoppingRunTools(1000);
assert.equal(calls.length, 1, 'capture does not issue a second API request');
assert.equal(calls[0].input, endpoint, 'the original endpoint is passed through unchanged');
assert.equal(calls[0].init, init, 'the original request options are passed through unchanged');
assert.equal((await pageResponse.json()).data[0].service_response.results.length, 8, 'page receives the unmodified response');
assert.equal(turn.shoppingBlocks[0].results.length, 8, 'all API results are captured, not only visible cards');
assert.equal(turn.shoppingBlocks[0].results[1].product.offers.length, 7, 'the captured API response keeps its raw offers unchanged');
assert.equal(ctx.abxIsRunToolEndpoint('https://evil.example.test/api/tap/v1/run_tool'), false, 'cross-origin endpoints are ignored');
assert.equal(ctx.abxParseShoppingRequestInfo(endpoint, JSON.stringify({ name: 'augment_with_images' })), null, 'other tools are ignored');
let unrelatedCloneCount = 0;
const unrelatedResponse = { clone() { unrelatedCloneCount++; return { json: async () => ({ data: [] }) }; } };
const previousFetch = ctx.origFetch;
ctx.origFetch = (input, options) => {
  if (options && typeof options.body === 'string' && options.body.includes('augment_with_images')) {
    calls.push({ input, init: options });
    return Promise.resolve(unrelatedResponse);
  }
  return previousFetch(input, options);
};
const unrelatedBody = JSON.stringify({
  type: 'tool_use', id: 'augment_with_images', name: 'augment_with_images',
  arguments: { q: 'Synthetic images' },
  signed_params: { conversation: convId, index: 0, q: 'Synthetic images', sig: 'imagesig', nonce: 'imagenonce' }
});
const unrelatedInit = { method: 'POST', body: unrelatedBody };
assert.equal(await ctx.__abxFetchWrapper(endpoint, unrelatedInit), unrelatedResponse, 'non-shopping response passes through unchanged');
await new Promise(resolve => setTimeout(resolve, 0));
assert.equal(unrelatedCloneCount, 0, 'non-shopping run_tool payloads are not cloned or parsed');
assert.equal(calls.length, 2, 'each original fetch is called once');

// A second response joins the second block by its signed request identity, not by product name or arrival order.
const secondInfo = ctx.abxParseShoppingRequestInfo(endpoint, JSON.stringify({
  type: 'tool_use', id: 'augment_with_shopping', name: 'augment_with_shopping',
  arguments: { q: 'Synthetic travel accessories', terminal: true },
  signed_params: { conversation: convId, index: 0, q: 'Synthetic travel accessories', sig: 'sig-b', nonce: 'nonce-b' }
}));
assert.equal(ctx.abxCaptureRunToolResponse(secondInfo, {
  data: [{ type: 'augment_with_shopping', query: secondInfo.query, signature: 'synthetic-response-signature-b', tool_use: { id: 'tool-b' }, service_response: { type: 'shopping', provider: 'synthetic', results: secondResults } }]
}), true);
assert.equal(turn.shoppingBlocks[1].results[0].title, 'USB-C Travel Case');

class FakeXHR {
  constructor() { this.listeners = {}; this.responseText = ''; this.sendCount = 0; }
  open(method, url) { this.openArgs = [method, url]; }
  send(body) { this.sendCount++; this.sendArgs = [body]; }
  addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); }
  dispatch(type) { for (const callback of this.listeners[type] || []) callback.call(this, { type, target: this }); }
}
ctx.window.XMLHttpRequest = FakeXHR;
vm.runInContext(extractXhrWrapper(), ctx, { filename: 'extract:xhr-wrapper' });
const xhrConversation = 'conv-xhr';
const xhrEventCtx = { convId: xhrConversation, index: 0 };
ctx.abxHandleEvent({ type: 'user', query: 'Synthetic XHR question' }, xhrEventCtx);
ctx.abxHandleEvent({ type: 'text_delta', delta: 'XHR answer.' }, xhrEventCtx);
ctx.abxHandleEvent({ type: 'augment_with_shopping', query: 'Synthetic XHR shopping',
  tool_use: { id: 'tool-xhr', signed_params: { conversation: xhrConversation, q: 'Synthetic XHR shopping', sig: 'sig-xhr', nonce: 'nonce-xhr' } }
}, xhrEventCtx);
const xhrEndpoint = 'https://search.brave.com/api/tap/v1/run_tool?live_conversation=conv-xhr&symmetric_key=synthetic-secret';
const xhrBody = JSON.stringify({ type: 'tool_use', id: 'augment_with_shopping', name: 'augment_with_shopping',
  arguments: { q: 'Synthetic XHR shopping', terminal: true },
  signed_params: { conversation: xhrConversation, index: 0, q: 'Synthetic XHR shopping', sig: 'sig-xhr', nonce: 'nonce-xhr' }
});
const xhr = new ctx.window.XMLHttpRequest();
xhr.open('POST', xhrEndpoint);
xhr.send(xhrBody);
xhr.responseText = JSON.stringify({ data: [{ type: 'augment_with_shopping', query: 'Synthetic XHR shopping',
  service_response: { type: 'shopping', provider: 'synthetic', results: secondResults } }] });
xhr.dispatch('load');
xhr.dispatch('loadend');
assert.deepEqual(xhr.openArgs, ['POST', xhrEndpoint]);
assert.deepEqual(xhr.sendArgs, [xhrBody]);
assert.equal(xhr.sendCount, 1, 'XHR passes the original request through once');
assert.equal(ctx.__ABX.convs[xhrConversation].turns[0].shoppingBlocks[0].results[0].title, 'USB-C Travel Case');

// Duplicate queries in separate turns remain tied to their signed event even when responses arrive in reverse order.
const repeatId = 'conv-repeat';
const repeatEvent = (index, signature, nonce) => {
  const local = { convId: repeatId, index };
  ctx.abxHandleEvent({ type: 'user', query: 'Same synthetic question ' + index }, local);
  ctx.abxHandleEvent({ type: 'text_delta', delta: 'Answer ' + index }, local);
  ctx.abxHandleEvent({ type: 'augment_with_shopping', query: 'Same synthetic query',
    tool_use: { id: 'repeat-' + index, signed_params: { conversation: repeatId, q: 'Same synthetic query', sig: signature, nonce } }
  }, local);
};
repeatEvent(0, 'sig-repeat-1', 'nonce-repeat-1');
repeatEvent(1, 'sig-repeat-2', 'nonce-repeat-2');
const repeatResponse = (index, query, signature, nonce) => ({
  type: 'tool_use', id: 'augment_with_shopping', name: 'augment_with_shopping',
  arguments: { q: query, terminal: true },
  signed_params: { conversation: repeatId, index, q: query, sig: signature, nonce }
});
const repeatEndpoint = endpoint.replace('live_conversation=conv-a', 'live_conversation=conv-repeat');
const infoSecond = ctx.abxParseShoppingRequestInfo(repeatEndpoint, JSON.stringify(repeatResponse(1, 'Same synthetic query', 'sig-repeat-2', 'nonce-repeat-2')));
const infoFirst = ctx.abxParseShoppingRequestInfo(repeatEndpoint, JSON.stringify(repeatResponse(0, 'Same synthetic query', 'sig-repeat-1', 'nonce-repeat-1')));
ctx.abxAttachShoppingResults(infoSecond, [{ title: 'Second turn result' }]);
ctx.abxAttachShoppingResults(infoFirst, [{ title: 'First turn result' }]);
assert.equal(ctx.__ABX.convs[repeatId].turns.find(item => item.index === 0).shoppingBlocks[0].results[0].title, 'First turn result');
assert.equal(ctx.__ABX.convs[repeatId].turns.find(item => item.index === 1).shoppingBlocks[0].results[0].title, 'Second turn result');

const ambiguousId = 'conv-ambiguous';
for (let index = 0; index < 2; index++) {
  const local = { convId: ambiguousId, index };
  ctx.abxHandleEvent({ type: 'user', query: 'Ambiguous question ' + index }, local);
  ctx.abxHandleEvent({ type: 'text_delta', delta: 'Answer ' + index }, local);
  ctx.abxHandleEvent({ type: 'augment_with_shopping', query: 'Ambiguous query', tool_use: { id: 'ambiguous-' + index } }, local);
}
assert.equal(ctx.abxAttachShoppingResults({ convId: ambiguousId, query: 'Ambiguous query', signature: '', nonce: '' }, [{ title: 'Must not be misattributed' }]), false);
assert.ok(ctx.__ABX.convs[ambiguousId].turns.every(item => item.shoppingBlocks[0].results === null), 'ambiguous repeated queries stay unattached');

// The visible conversation receives projected shopping blocks at the same prose boundaries.
ctx.location.search = '?conversation=conv-a';
ctx.window.location.search = ctx.location.search;
const built = await ctx.abxBuildVisibleConversation('auto');
const assistant = built.conversation.find(message => message.type === 'assistant');
assert.equal(assistant.content, turn.answerMd);
assert.equal(assistant.shoppingBlocks.length, 2);
assert.equal(assistant.shoppingBlocks[0].offset, firstPart.length);
assert.equal(assistant.shoppingBlocks[1].offset, firstPart.length + middlePart.length + inlineEntityText.length + afterEntity.length);

// Markdown keeps both blocks in place, applies the approved URL/offer dedup rules, and keeps formal Sources separate.
const markdown = ctx.generateMarkdown('Synthetic', built.conversation, 'api', '');
const firstHeading = markdown.indexOf('### Shopping results');
const secondHeading = markdown.indexOf('### Shopping results', firstHeading + 1);
const nextAnswerHeading = markdown.indexOf('## Best for Open-Ear / Value: Synthetic Headphones', secondHeading);
assert.ok(firstHeading >= 0 && secondHeading > firstHeading);
assert.ok(markdown.indexOf('Intro paragraph.') < firstHeading);
assert.ok(firstHeading < markdown.indexOf('Middle paragraph.'));
assert.ok(markdown.indexOf('Middle paragraph.') < markdown.indexOf('Inline Device'));
assert.ok(markdown.indexOf('Inline Device') < secondHeading);
assert.ok(secondHeading < nextAnswerHeading && nextAnswerHeading < markdown.indexOf('Final paragraph.'));
const secondBlockRowStart = markdown.indexOf('| 1. ', secondHeading);
const secondBlockRowEnd = markdown.indexOf('\n', secondBlockRowStart);
assert.ok(secondBlockRowStart >= 0 && secondBlockRowEnd >= 0);
assert.equal(markdown.slice(secondBlockRowEnd, nextAnswerHeading), '\n\n',
  'a shopping table is followed by exactly one blank line before the next heading');
const noisyGapContent = 'Intro before shopping.\n\n\n\n\n\n\n\n## Xiaomi 17T';
const noisyGapMarkdown = ctx.abxMarkdownWithShopping(noisyGapContent, [
  { offset: 'Intro before shopping.'.length, results: [results[0]] }
]);
const noisyGapHeading = noisyGapMarkdown.indexOf('## Xiaomi 17T');
const noisyGapRowStart = noisyGapMarkdown.indexOf('| 1. ', noisyGapMarkdown.indexOf('### Shopping results'));
const noisyGapRowEnd = noisyGapMarkdown.indexOf('\n', noisyGapRowStart);
assert.equal(noisyGapMarkdown.slice(noisyGapRowEnd, noisyGapHeading), '\n\n',
  'excess blank lines in captured Markdown are collapsed to one blank line after the table');
const endBlockConversation = [
  { type: 'user', content: 'Synthetic source question', index: 1 },
  { type: 'assistant', content: 'Answer paragraph.', index: 1, shoppingBlocks: [
    { query: 'Synthetic source offers', offset: 'Answer paragraph.'.length, results: [results[0]] }
  ] }
];
endBlockConversation.sourcesByTurn = [{ index: 1, citations: [
  { title: 'Synthetic source', url: 'https://source.example.test/article' }
] }];
const endBlockMarkdown = ctx.generateMarkdown('Synthetic', endBlockConversation, 'api', '');
const endBlockTableRow = endBlockMarkdown.indexOf('| 1. ', endBlockMarkdown.indexOf('### Shopping results'));
const endBlockTableRowEnd = endBlockMarkdown.indexOf('\n', endBlockTableRow);
const endBlockSources = endBlockMarkdown.indexOf('**Sources**', endBlockTableRowEnd);
assert.equal(endBlockMarkdown.slice(endBlockTableRowEnd, endBlockSources), '\n\n',
  'a shopping table at the end of an answer has one blank line before cited Sources');
assert.ok(secondHeading < markdown.indexOf('**Sources**'), 'shopping blocks are not conflated with formal Sources');
assert.equal((markdown.match(/^### Shopping results$/gm) || []).length, 2, 'heading omits the shopping query');
assert.doesNotMatch(markdown, /Synthetic regional headphones|Synthetic travel accessories|items? returned by the shopping API/i);
assert.doesNotMatch(markdown, /A neutral synthetic item|4\.9|42|currency unspecified/i, 'verbose descriptions, ratings, and raw product-price fields are omitted');
assert.match(markdown, /Brave-reported prices may be cached and may not match current retailer prices; they are not verified against retailer listings/,
  'price data is disclosed as source-reported and not current/verified');
assert.doesNotMatch(markdown, /Exact duplicate should not render/,
  'an exact top-level emitted-URL duplicate is removed');
assert.equal((markdown.match(/\|\s*\d+\. /g) || []).length, 7,
  'the first block contains six URL-deduplicated records and the second block one record');
const firstGridRowStart = markdown.indexOf('| 1. US$99.00 — shop-us.example.test — [Studio Headphones (www alias record)](https://www.shop-us.example.test/product/one)');
assert.ok(firstGridRowStart >= 0, 'the first shopping block is a three-column Markdown table and the www alias wins');
const firstGridRowEnd = markdown.indexOf('\n', firstGridRowStart);
const firstGridRow = markdown.slice(firstGridRowStart, firstGridRowEnd);
assert.equal((firstGridRow.match(/\|\s*\d+\. /g) || []).length, 3, 'the first table row holds three products');
assert.ok(firstGridRow.indexOf('US$99.00') < firstGridRow.indexOf('shop-us.example.test')
  && firstGridRow.indexOf('shop-us.example.test') < firstGridRow.indexOf('[Studio Headphones (www alias record)]'), 'cells retain plain-text price–domain followed by a linked title');
assert.doesNotMatch(firstGridRow, /\[US\$99\.00\]|\[shop-us\.example\.test\]/, 'primary price and merchant domain are not links');
assert.ok(firstGridRow.indexOf('| 2. ') < firstGridRow.indexOf('| 3. '), 'regional and distinct records keep their API order');
assert.doesNotMatch(markdown, /EUR 85\.00|GBP 85\.00/,
  'secondary prices that reuse the primary offer destination are omitted');
assert.match(markdown, /Other Brave-reported prices at this alternate destination \(not separate verified live offers\): \[EUR 75\.00\]\(https:\/\/shop-eu\.example\.test\/offer\/two\); \[EUR 70\.00\]\(https:\/\/shop-eu\.example\.test\/offer\/two\)/,
  'distinct reported prices at a different destination remain linked and clearly framed');
assert.equal((markdown.match(/EUR 89\.00/g) || []).length, 1, 'the duplicate primary offer does not reappear as a second price');
assert.match(markdown, /\[Apple Accessory One\]\(https:\/\/www\.apple\.example\.test\/shop\/product\/ABC123\/accessory-one\)/,
  'a product-specific URL replaces a generic category URL in the title link');
assert.match(markdown, /\[Apple Accessory Two\]\(https:\/\/www\.apple\.example\.test\/shop\/product\/XYZ456\/accessory-two\)/,
  'two cards sharing a generic item.url remain distinct when their product-specific URLs differ');
assert.match(markdown, /\[Open-box Headphones\]\(https:\/\/www\.bestbuy\.example\.test\/product\/headphones\/sku123\/openbox\?condition=open-box\)/,
  'the more-specific open-box item.url is retained over product.url');
assert.match(markdown, /\[Replacement Cable! \(2026\)\]\(https:\/\/accessories\.example\.test\/cable\)/, 'ordinary punctuation is not blanket-escaped');
assert.doesNotMatch(markdown, /<https:\/\//, 'Markdown links do not wrap destinations in angle brackets');
assert.match(markdown, /\| 1\. CAD 22\.00 — travel\.example\.test — \[USB-C Travel Case\]\(https:\/\/travel\.example\.test\/case\) \|/, 'the primary price/domain stay plain text and only the title is linked');
assert.doesNotMatch(markdown.slice(secondHeading, nextAnswerHeading), /\n---\n/, 'no synthetic Markdown divider is added at the answer boundary');
assert.match(markdown, /\*\*Sources\*\*/);
const markdownPreview = ctx.marked.parse(markdown);
assert.equal((markdownPreview.match(/<table\b/g) || []).length, 2, 'each shopping block renders as a Markdown product grid');
assert.equal((markdownPreview.match(/<td\b/g) || []).length, 9, 'the three-column grids pad the final rows after URL deduplication');

// Generate real Marked HTML in both HTML and PDF modes; product blocks are static text-and-link content.
const html = ctx.generateHTML('Synthetic', built.conversation, 'api', true, { chatUrl: '', shoppingInPrint: false });
const htmlWithShoppingPrint = ctx.generateHTML('Synthetic', built.conversation, 'api', true, { chatUrl: '', shoppingInPrint: true });
const pdfHtml = ctx.generateHTML('Synthetic', built.conversation, 'api', true, { pdfMode: 'reading', chatUrl: '' });
const printFriendlyPdfHtml = ctx.generateHTML('Synthetic', built.conversation, 'api', true, { pdfMode: 'printing', chatUrl: '' });
assert.match(html, /<style id="hide-shopping-print">[\s\S]*@media print \{ \.shopping-block \{ display: none !important; \} \}/, 'unchecked HTML print option hides shopping only in print media');
assert.doesNotMatch(htmlWithShoppingPrint, /id="hide-shopping-print"/, 'checked HTML print option includes shopping in print');
assert.doesNotMatch(pdfHtml, /id="hide-shopping-print"/, 'Reading PDF keeps shopping results');
assert.match(printFriendlyPdfHtml, /id="hide-shopping-print"/);
assert.match(printFriendlyPdfHtml, /\.shopping-block \{ display: none !important; \}/, 'Print-friendly PDF hides shopping results');
const readingPrintCss = ctx.buildPrintCSS(ctx.loadFontSettings(), 'reading');
const paperPrintCss = ctx.buildPrintCSS(ctx.loadFontSettings(), 'printing');
const downloadedHtmlPrintCss = ctx.buildPrintCSS(ctx.loadFontSettings(), null);
assert.match(readingPrintCss, /Reading keeps the HTML light-reader presentation/,
  'Reading PDF documents and enables its HTML-like print layer');
assert.match(readingPrintCss, /font-family: var\(--font-base\) !important/,
  'Reading PDF restores the HTML body/font stack');
assert.match(readingPrintCss, /font-family: var\(--font-mono\) !important/,
  'Reading PDF restores the HTML monospace stack');
assert.match(readingPrintCss, /background: #f8fafc !important/,
  'Reading PDF retains the HTML-like light page ground');
assert.match(readingPrintCss, /line-height: 1\.7 !important/,
  'Reading PDF restores the roomier reader line spacing');
assert.match(readingPrintCss, /\.header \{[\s\S]*border-radius: var\(--radius-lg\) !important/,
  'Reading PDF retains the HTML header card');
assert.match(readingPrintCss, /print-color-adjust: economy/,
  'Reading PDF keeps the approved economy print-color policy');
assert.doesNotMatch(paperPrintCss, /font-family: var\(--font-base\) !important/,
  'Print-friendly PDF keeps its paper-oriented system-font fallback');
assert.match(downloadedHtmlPrintCss, /font-family: system-ui, -apple-system, BlinkMacSystemFont/,
  'Downloaded HTML Ctrl+P retains its existing system-font fallback');
assert.match(downloadedHtmlPrintCss, /font-size: 12\.48px !important/,
  'Downloaded HTML Ctrl+P retains its existing print-scale root type');
assert.match(downloadedHtmlPrintCss, /print-color-adjust: economy/,
  'Downloaded HTML Ctrl+P retains the approved economy print-color policy');
assert.doesNotMatch(downloadedHtmlPrintCss, /Reading keeps the HTML light-reader presentation/,
  'Downloaded HTML Ctrl+P remains separate from the direct Reading profile');
for (const output of [html, htmlWithShoppingPrint, pdfHtml, printFriendlyPdfHtml]) {
  assert.match(output, /class="shopping-block"/);
  assert.match(output, /class="shopping-block-title">Shopping results<\/h3>/);
  assert.match(output, /class="shopping-grid"/);
  assert.match(output, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.equal((output.match(/class="shopping-block"/g) || []).length, 2);
  assert.equal((output.match(/class="shopping-item"/g) || []).length, 7,
    'HTML/PDF keeps six deduplicated first-block records plus the second-block record');
  assert.match(output, /Studio Headphones/);
  assert.match(output, /Replacement Cable! \(2026\)/);
  assert.match(output, /Apple Accessory One/);
  assert.match(output, /Apple Accessory Two/);
  assert.match(output, /Open-box Headphones/);
  assert.match(output, /USB-C Travel Case/);
  assert.match(output, /Brave-reported prices may be cached and may not match current retailer prices; they are not verified against retailer listings/);
  assert.match(output, /US\$99\.00/);
  assert.match(output, /EUR 89\.00/);
  assert.doesNotMatch(output, /EUR 85\.00|GBP 85\.00/,
    'secondary values at the primary offer destination are suppressed');
  assert.match(output, /EUR 75\.00/);
  assert.match(output, /EUR 70\.00/);
  assert.match(output, /Other Brave-reported prices at this alternate destination \(not separate verified live offers\):/);
  assert.doesNotMatch(output, /Other offers:/);
  assert.match(output, /<a class="shopping-offer-link" href="https:\/\/shop-eu\.example\.test\/offer\/two"[^>]*>EUR 75\.00<\/a>/, 'an alternate-destination price stays clickable');
  assert.match(output, /<a class="shopping-offer-link" href="https:\/\/shop-eu\.example\.test\/offer\/two"[^>]*>EUR 70\.00<\/a>/, 'distinct values sharing an alternate destination stay clickable');
  assert.match(output, /<span class="shopping-price">US\$99\.00<\/span>/, 'primary prices render as plain text');
  assert.match(output, /<span class="shopping-merchant">shop-us\.example\.test<\/span>/, 'merchant domains render as plain text');
  assert.doesNotMatch(output, /shopping-price-link|shopping-domain-link/, 'primary price and domain have no link classes');
  assert.match(output, /<a class="shopping-title-link" href="https:\/\/shop-eu\.example\.test\/product\/one"[^>]*>Studio Headphones<\/a>/, 'only the product title links to the primary product');
  assert.match(output, /<a class="shopping-title-link" href="https:\/\/www\.shop-us\.example\.test\/product\/one"[^>]*>Studio Headphones \(www alias record\)<\/a>/,
    'the www URL alias record supplies the displayed card and title destination');
  assert.match(output, /<a class="shopping-title-link" href="https:\/\/www\.apple\.example\.test\/shop\/product\/ABC123\/accessory-one"[^>]*>Apple Accessory One<\/a>/,
    'the product-specific URL is used instead of the generic category route');
  assert.match(output, /<a class="shopping-title-link" href="https:\/\/www\.bestbuy\.example\.test\/product\/headphones\/sku123\/openbox\?condition=open-box"[^>]*>Open-box Headphones<\/a>/,
    'the more-specific open-box destination is kept');
  assert.doesNotMatch(output, /Exact duplicate should not render/);
  assert.doesNotMatch(output, /Offer [12]:|items? returned by the shopping API|Synthetic regional headphones|Synthetic travel accessories|A neutral synthetic item|4\.9|currency unspecified|<https:\/\//i);
  assert.doesNotMatch(output, /enrichment-carousel|View all/i);
  assert.doesNotMatch(output, /<button[^>]*shopping/i, 'shopping is not rendered as an interactive carousel');
}
const firstShoppingHtml = html.indexOf('class="shopping-block"');
const secondShoppingHtml = html.indexOf('class="shopping-block"', firstShoppingHtml + 1);
const nextHtmlHeading = html.indexOf('Best for Open-Ear / Value: Synthetic Headphones', secondShoppingHtml);
assert.ok(html.indexOf('Intro paragraph.') < firstShoppingHtml);
assert.ok(firstShoppingHtml < html.indexOf('Middle paragraph.'));
assert.ok(html.indexOf('Middle paragraph.') < html.indexOf('Inline Device'));
assert.ok(html.indexOf('Inline Device') < secondShoppingHtml);
assert.ok(secondShoppingHtml < nextHtmlHeading);
assert.ok(pdfHtml.includes('@media print') && pdfHtml.includes('shopping-block'), 'PDF shares the static HTML renderer and print CSS');
// Diagnostics contain only the reviewed allowlist, with counts rather than transcript or network data.
const attempt = ctx.abxBeginExportDiagnostics({
  mode: 'api',
  formats: { markdown: true, html: true, pdf: true },
  pdfProfile: 'printing'
});
ctx.abxUpdateExportDiagnostics(attempt, built.conversation);
ctx.abxFinishExportDiagnostics(attempt, 'none');
vm.runInContext(`
  __ABX_LAST_EXPORT_DIAGNOSTICS.question = 'PRIVATE_QUESTION';
  __ABX_LAST_EXPORT_DIAGNOSTICS.stack = 'PRIVATE_STACK';
  __ABX_LAST_EXPORT_DIAGNOSTICS.url = 'https://private.example.test/conversation';
  __ABX_LAST_EXPORT_DIAGNOSTICS.nonce = 'PRIVATE_NONCE';
`, ctx);
const reportText = ctx.abxBuildDiagnosticsReport({
  mode: 'clipboard',
  formats: { markdown: false, html: true, pdf: true },
  pdfProfile: 'reading'
});
const report = JSON.parse(reportText);
assert.deepEqual(Object.keys(report), ['scriptVersion', 'selectedMode', 'selectedFormats', 'selectedPdfProfile', 'lastAttempt']);
assert.deepEqual(Object.keys(report.lastAttempt), ['mode', 'formats', 'pdfProfile', 'failureCategory', 'elapsedMs', 'counts']);
assert.deepEqual(Object.keys(report.lastAttempt.counts), ['questions', 'visibleAnswers', 'matches', 'citations', 'shoppingBlocks', 'shoppingItems', 'cancelledDownloads', 'unconfirmedDownloads']);
assert.equal(report.selectedMode, 'clipboard');
assert.equal(report.lastAttempt.mode, 'api');
assert.equal(report.lastAttempt.failureCategory, 'none');
assert.equal(report.lastAttempt.counts.questions, 1);
assert.equal(report.lastAttempt.counts.visibleAnswers, 1);
assert.equal(report.lastAttempt.counts.matches, 1);
assert.equal(report.lastAttempt.counts.citations, 1);
assert.equal(report.lastAttempt.counts.shoppingBlocks, 2);
assert.equal(report.lastAttempt.counts.shoppingItems, 9);
assert.doesNotMatch(reportText, /PRIVATE_|https?:|conversation|nonce|signature|cookie|localStorage|stack/i);

// Previewing does not write to the clipboard; only the separate confirmation button does.
class FakeElement {
  constructor(tag) {
    this.tagName = String(tag || '').toUpperCase();
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.style = {};
    this.parentNode = null;
    this.textContent = '';
    this.value = '';
    this.disabled = false;
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); }
  removeChild(child) { this.children = this.children.filter(item => item !== child); child.parentNode = null; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  focus() {}
  select() {}
}
function findElement(root, predicate) {
  if (predicate(root)) return root;
  for (const child of root.children || []) {
    const found = findElement(child, predicate);
    if (found) return found;
  }
  return null;
}
const body = new FakeElement('body');
ctx.document = {
  body,
  createElement: tag => new FakeElement(tag),
  execCommand: () => true
};
const clipboardWrites = [];
vm.runInContext(`__ABX_NATIVE_CLIPBOARD_WRITE_TEXT = function (text) { globalThis.__clipboardWrites.push(String(text)); return Promise.resolve(); };`, ctx);
ctx.__clipboardWrites = clipboardWrites;
ctx.navigator.clipboard = {};
const previewSelection = { mode: 'api', formats: { markdown: true, html: false, pdf: false }, pdfProfile: 'reading' };
const preview = ctx.showDiagnosticsPreview(previewSelection);
assert.equal(clipboardWrites.length, 0, 'opening the redacted preview never copies automatically');
const previewReport = findElement(preview, node => node.className === 'abx-diagnostics-report');
assert.equal(previewReport.textContent, ctx.abxBuildDiagnosticsReport(previewSelection));
assert.doesNotMatch(previewReport.textContent, /PRIVATE_|https?:|conversation|nonce|signature|cookie|localStorage|stack/i);
const warning = findElement(preview, node => node.className === 'abx-diagnostics-warning');
assert.match(warning.textContent, /replace whatever is currently on your clipboard/i);
const copyButton = findElement(preview, node => node.id === 'copy-diagnostics-confirm');
assert.ok(copyButton, 'a second explicit confirmation button is present');
await copyButton.listeners.click[0]({});
assert.equal(clipboardWrites.length, 1, 'the report is copied only after explicit confirmation');
assert.equal(JSON.parse(clipboardWrites[0]).scriptVersion, '1.5.9');
const status = findElement(preview, node => node.attributes.role === 'status');
assert.match(status.textContent, /clipboard was replaced/i);
const cancelPreview = ctx.showDiagnosticsPreview(previewSelection);
const cancelButton = findElement(cancelPreview, node => node.textContent === 'Cancel');
await cancelButton.listeners.click[0]({});
assert.equal(clipboardWrites.length, 1, 'canceling the preview does not replace the clipboard');
assert.equal(calls.length, 2, 'diagnostics preview and copy issue no network request');

console.log('PASS passive /run_tool fetch and XHR capture with request/response pass-through');
console.log('PASS signed query/turn association, original answer positions, and raw-capture preservation');
console.log('PASS product URL selection, exact/www top-level dedup, primary-destination suppression, and alternate-offer rendering');
console.log('PASS Markdown, static HTML, and PDF HTML rendering with formal Sources kept separate');
console.log('PASS strict diagnostics allowlist, redacted preview, and explicit clipboard confirmation');
console.log('PASS concise export dialog copy, PDF-style placement/reveal, and local shopping-capture status');
console.log('6 passed, 0 failed. Synthetic offline regression only; no live Brave or userscript-manager test.');
