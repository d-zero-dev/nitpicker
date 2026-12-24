import { describe, expect, it } from 'vitest';

import { generatePredictedUrls } from './generate-predicted-urls.js';

describe('generatePredictedUrls', () => {
	it('step=1, count=3 で3つのURLを生成する', () => {
		const pattern = { tokenIndex: 1, step: 1, currentNumber: 3 };
		const urls = generatePredictedUrls(pattern, '//example.com/page/3', 3);
		expect(urls).toEqual([
			'//example.com/page/4',
			'//example.com/page/5',
			'//example.com/page/6',
		]);
	});

	it('step=10, count=2 で2つのURLを生成する', () => {
		const pattern = { tokenIndex: 1, step: 10, currentNumber: 20 };
		const urls = generatePredictedUrls(pattern, '//example.com/page/20', 2);
		expect(urls).toEqual(['//example.com/page/30', '//example.com/page/40']);
	});

	it('クエリパターンのURLを生成する', () => {
		const pattern = { tokenIndex: 1, step: 1, currentNumber: 2 };
		const urls = generatePredictedUrls(pattern, '//example.com/list?p=2&sort=name', 2);
		expect(urls).toEqual([
			'//example.com/list?p=3&sort=name',
			'//example.com/list?p=4&sort=name',
		]);
	});

	it('count=0 で空配列を返す', () => {
		const pattern = { tokenIndex: 1, step: 1, currentNumber: 3 };
		const urls = generatePredictedUrls(pattern, '//example.com/page/3', 0);
		expect(urls).toEqual([]);
	});

	it('深いパスのURLを生成する', () => {
		const pattern = { tokenIndex: 2, step: 1, currentNumber: 3 };
		const urls = generatePredictedUrls(pattern, '//example.com/a/b/3/c', 2);
		expect(urls).toEqual(['//example.com/a/b/4/c', '//example.com/a/b/5/c']);
	});

	it('ゼロ埋め幅を保つ', () => {
		const pattern = { tokenIndex: 1, step: 1, currentNumber: 1 };
		const urls = generatePredictedUrls(pattern, '//example.com/page/01', 2);
		expect(urls).toEqual(['//example.com/page/02', '//example.com/page/03']);
	});

	it('元トークンの桁数+1を超えるトークンは生成せず打ち切る', () => {
		const pattern = { tokenIndex: 1, step: 90, currentNumber: 9 };
		const urls = generatePredictedUrls(pattern, '//example.com/page/9', 3);
		// i=1：99は2桁で、元の桁数（1桁）+1以内なので、生成する
		// i=2：189は3桁で、元の桁数+1を超えるので、ここで打ち切る
		expect(urls).toEqual(['//example.com/page/99']);
	});

	it('safe integer を超えるトークンは生成せず打ち切る', () => {
		const pattern = {
			tokenIndex: 1,
			step: Number.MAX_SAFE_INTEGER,
			currentNumber: Number.MAX_SAFE_INTEGER,
		};
		const urls = generatePredictedUrls(pattern, '//example.com/page/9007199254740991', 5);
		expect(urls).toEqual([]);
	});

	it('報告された 1.7715854126052197e+120 形状は生成不可能である（回帰テスト）', () => {
		// この値は、無関係な2つのページのURLを比較したために、stepが予測のたびに2倍になって
		// 生じた。数値をURLの文字列に変換するのはこの関数なので、stepがどれだけ大きくても、
		// 指数表記を含むURLを生成しないことを、ここで検証する。
		const pattern = {
			tokenIndex: 2,
			step: 1e100,
			currentNumber: 1.7715854126052197e100,
		};
		const urls = generatePredictedUrls(pattern, '//example.com/news/date/2024/', 10);
		for (const url of urls) {
			expect(url).not.toMatch(/e[+-]\d+/i);
		}
		// 1回目の計算で安全な整数の範囲を超えるので、1件も生成しない
		expect(urls).toEqual([]);
	});
});
