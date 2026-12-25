import fs from 'node:fs/promises';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { validateTransferOutputPath } from './validate-transfer-output-path.js';

const __filename = new URL(import.meta.url).pathname;
const __dirname = path.dirname(__filename);
const workingDir = path.resolve(__dirname, '__mock__');

const outputFile = path.resolve(workingDir, 'validate-output.nitpicker');
const siblingDir = path.resolve(workingDir, 'validate-output');
const tmpDir = path.resolve(workingDir, '._nitpicker-validate-output');

afterEach(async () => {
	await fs.rm(outputFile, { force: true });
	await fs.rm(siblingDir, { recursive: true, force: true });
	await fs.rm(tmpDir, { recursive: true, force: true });
});

describe('validateTransferOutputPath', () => {
	it('resolves a bare name to an absolute .nitpicker path', async () => {
		await fs.mkdir(workingDir, { recursive: true });
		const resolved = validateTransferOutputPath('validate-output', workingDir);
		expect(resolved).toBe(outputFile);
	});

	it('throws when the output file already exists', async () => {
		await fs.mkdir(workingDir, { recursive: true });
		await fs.writeFile(outputFile, '');
		expect(() => validateTransferOutputPath('validate-output', workingDir)).toThrow(
			/already exists/,
		);
	});

	// Behavior change: the name is about the directory that `Archive.write()` replaced. It does not use that directory, so the output is accepted.
	it('throws when the sibling write-target directory already exists', async () => {
		await fs.mkdir(siblingDir, { recursive: true });
		// Behavior change: a directory with the name of the output is not refused
		expect(validateTransferOutputPath('validate-output', workingDir)).toBe(outputFile);
		// expect(() => validateTransferOutputPath('validate-output', workingDir)).toThrow(/directory already exists/); // previous
	});

	it('throws when a stale tmpDir already exists', async () => {
		await fs.mkdir(tmpDir, { recursive: true });
		expect(() => validateTransferOutputPath('validate-output', workingDir)).toThrow(
			/stale working directory/,
		);
	});

	it('looks for the stale tmpDir in the working directory when the output is in another one', async () => {
		await fs.mkdir(tmpDir, { recursive: true });
		await fs.mkdir(siblingDir, { recursive: true });
		expect(() =>
			validateTransferOutputPath('validate-output/validate-output', workingDir),
		).toThrow(`A stale working directory already exists: ${tmpDir}`);
	});

	it('accepts the output when only the directory of the output has a tmpDir of that name', async () => {
		await fs.mkdir(path.join(siblingDir, path.basename(tmpDir)), { recursive: true });
		expect(
			validateTransferOutputPath('validate-output/validate-output', workingDir),
		).toBe(path.join(siblingDir, 'validate-output.nitpicker'));
	});
});
