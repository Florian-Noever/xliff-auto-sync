/**
 * README preview: a commit made in the Source Control view is followed by an automatic
 * `Xliff Translations` commit of the synced translation files. Recorded with vscode-readme-preview
 * by `npm run preview`, which also installs XLIFF Sync, the extension's dependency.
 *
 * XLIFF Sync's default command, Build with Translations, needs the AL compiler and Business Central
 * symbols, so the demo syncs with XLIFF Sync's Synchronize Translation Units instead and ships the
 * regenerated `.g.xlf` as if the build had written it.
 */

import path from 'node:path';

import { defineScenario } from 'vscode-readme-preview';

/** The number AL writes into a trans-unit id for a name: FNV-1a over UTF-16LE, offset by int.MaxValue. */
function alNameHash(name: string): string {
    let hash = 0x811c9dc5 | 0;
    for (let index = 0; index < name.length; index++) {
        const unit = name.charCodeAt(index);
        hash = Math.imul(hash ^ (unit & 0xff), 16777619);
        hash = Math.imul(hash ^ (unit >>> 8), 16777619);
    }
    return String(hash + 2147483647);
}

const STAGES = ['tables', 'card', 'rating'] as const;
type Stage = typeof STAGES[number];

// [since, object type, object name, member kind, member name, property, source, German translation]
const UNITS: ReadonlyArray<readonly [Stage, string, string, string, string, string, string, string]> = [
    ['tables', 'Table', 'Contoso Customer', '', '', 'Caption', 'Contoso Customer', 'Contoso-Debitor'],
    ['tables', 'Table', 'Contoso Customer', 'Field', 'No.', 'Caption', 'No.', 'Nr.'],
    ['tables', 'Table', 'Contoso Customer', 'Field', 'Name', 'Caption', 'Name', 'Name'],
    ['tables', 'Table', 'Contoso Customer', 'Field', 'Credit Limit', 'Caption', 'Credit Limit', 'Kreditlimit'],
    ['rating', 'Table', 'Contoso Customer', 'Field', 'Rating', 'Caption', 'Rating', ''],
    ['card', 'Page', 'Contoso Customer Card', '', '', 'Caption', 'Contoso Customer Card', 'Contoso-Debitorenkarte'],
    ['card', 'Page', 'Contoso Customer Card', 'Control', 'General', 'Caption', 'General', 'Allgemein'],
    ['card', 'Page', 'Contoso Customer Card', 'Control', 'No.', 'ToolTip', 'Specifies the number of the customer.', 'Gibt die Nummer des Debitors an.'],
    ['card', 'Page', 'Contoso Customer Card', 'Control', 'Name', 'ToolTip', 'Specifies the name of the customer.', 'Gibt den Namen des Debitors an.'],
    ['card', 'Page', 'Contoso Customer Card', 'Control', 'Credit Limit', 'ToolTip', 'Specifies the maximum amount the customer can owe.', 'Gibt den Höchstbetrag an, den der Debitor schulden darf.'],
    ['rating', 'Page', 'Contoso Customer Card', 'Control', 'Rating', 'ToolTip', 'Specifies how satisfied the customer is, from 0 to 5.', ''],
    ['tables', 'Table', 'Contoso Setup', '', '', 'Caption', 'Contoso Setup', 'Contoso Einrichtung'],
    ['tables', 'Table', 'Contoso Setup', 'Field', 'Primary Key', 'Caption', 'Primary Key', 'Primärschlüssel'],
    ['tables', 'Table', 'Contoso Setup', 'Field', 'Customer Nos.', 'Caption', 'Customer Nos.', 'Debitorennummern']
];

const escapeXml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A translation file as the AL compiler writes it: BOM, CRLF, one group of trans-units. */
function xliff(language: string, stage: Stage): string {
    const lines = [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<xliff version="1.2" xmlns="urn:oasis:names:tc:xliff:document:1.2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="urn:oasis:names:tc:xliff:document:1.2 xliff-core-1.2-transitional.xsd">',
        `  <file datatype="xml" source-language="en-US" target-language="${language}" original="Contoso App">`,
        '    <body>',
        '      <group id="body">'
    ];
    for (const [since, type, name, kind, member, property, source, translation] of UNITS) {
        if (STAGES.indexOf(since) > STAGES.indexOf(stage) || (language !== 'en-US' && !translation)) {
            continue;
        }
        const id = [`${type} ${alNameHash(name)}`, ...(kind ? [`${kind} ${alNameHash(member)}`] : []), `Property ${alNameHash(property)}`].join(' - ');
        const note = [`${type} ${name}`, ...(kind ? [`${kind} ${member}`] : []), `Property ${property}`].join(' - ');
        lines.push(
            `        <trans-unit id="${id}" size-unit="char" translate="yes" xml:space="preserve">`,
            `          <source>${escapeXml(source)}</source>`,
            ...(language === 'en-US' ? [] : [`          <target state="translated">${escapeXml(translation)}</target>`]),
            '          <note from="Developer" annotates="general" priority="2" />',
            `          <note from="Xliff Generator" annotates="general" priority="3">${escapeXml(note)}</note>`,
            '        </trans-unit>'
        );
    }
    lines.push('      </group>', '    </body>', '  </file>', '</xliff>');
    return '﻿' + lines.join('\r\n');
}

const CUSTOMER_TABLE = (rating: boolean): string => `table 50100 "Contoso Customer"
{
    Caption = 'Contoso Customer';
    DataClassification = CustomerContent;

    fields
    {
        field(1; "No."; Code[20])
        {
            Caption = 'No.';
        }
        field(2; Name; Text[100])
        {
            Caption = 'Name';
        }
        field(3; "Credit Limit"; Decimal)
        {
            Caption = 'Credit Limit';
            MinValue = 0;
        }
${rating ? `        field(4; Rating; Integer)
        {
            Caption = 'Rating';
            MinValue = 0;
            MaxValue = 5;
        }
` : ''}    }

    keys
    {
        key(PK; "No.")
        {
            Clustered = true;
        }
    }
}
`;

const CUSTOMER_CARD = (rating: boolean): string => `page 50100 "Contoso Customer Card"
{
    Caption = 'Contoso Customer Card';
    PageType = Card;
    SourceTable = "Contoso Customer";
    ApplicationArea = All;
    UsageCategory = Documents;

    layout
    {
        area(Content)
        {
            group(General)
            {
                Caption = 'General';

                field("No."; Rec."No.")
                {
                    ToolTip = 'Specifies the number of the customer.';
                }
                field(Name; Rec.Name)
                {
                    ToolTip = 'Specifies the name of the customer.';
                }
                field("Credit Limit"; Rec."Credit Limit")
                {
                    ToolTip = 'Specifies the maximum amount the customer can owe.';
                }
${rating ? `                field(Rating; Rec.Rating)
                {
                    ToolTip = 'Specifies how satisfied the customer is, from 0 to 5.';
                }
` : ''}            }
        }
    }
}
`;

const SETUP_TABLE = `table 50101 "Contoso Setup"
{
    Caption = 'Contoso Setup';
    DataClassification = CustomerContent;

    fields
    {
        field(1; "Primary Key"; Code[10])
        {
            Caption = 'Primary Key';
        }
        field(2; "Customer Nos."; Code[20])
        {
            Caption = 'Customer Nos.';
        }
    }

    keys
    {
        key(PK; "Primary Key")
        {
            Clustered = true;
        }
    }
}
`;

const APP_JSON = JSON.stringify({
    id: '6f2a4c1e-8d3b-4a57-9e0f-2b7c5d8e1a90',
    publisher: 'Contoso',
    version: '1.0.0.0',
    platform: '27.0.0.0',
    application: '27.0.0.0',
    idRanges: [{ from: 50100, to: 50149 }],
    runtime: '16.0',
    features: ['TranslationFile', 'NoImplicitWith']
}, null, 2) + '\n';

const BASE_FILE = 'Translations/Contoso App.g.xlf';
const GERMAN_FILE = 'Translations/Contoso App.de-DE.xlf';

export default defineScenario({
    name: 'xliff-auto-sync',
    settings: {
        'xliffAutoSync.syncCommand': 'xliffSync.synchronizeSources',
        'xliffSync.keepEditorOpenAfterSync': false
    },
    prepare({ demo, git, writeFiles }) {
        const origin = path.join(demo, 'origin.git');
        const repository = path.join(demo, 'contoso-app');
        git(demo, 'init', '--bare', '-q', '-b', 'main', origin);
        git(demo, 'init', '-q', '-b', 'main', repository);
        writeFiles(repository, {
            '.gitignore': '.alpackages/\n.snapshots/\n*.app\n',
            'app.json': APP_JSON,
            'src/ContosoCustomer.Table.al': CUSTOMER_TABLE(false),
            'src/ContosoSetup.Table.al': SETUP_TABLE,
            [BASE_FILE]: xliff('en-US', 'tables'),
            [GERMAN_FILE]: xliff('de-DE', 'tables')
        });
        git(repository, 'add', '-A');
        git(repository, 'commit', '-q', '-m', 'Add customers and setup');
        writeFiles(repository, { 'src/ContosoCustomerCard.Page.al': CUSTOMER_CARD(false), [BASE_FILE]: xliff('en-US', 'card') });
        git(repository, 'add', '-A');
        git(repository, 'commit', '-q', '-m', 'Add the customer card');
        writeFiles(repository, { [GERMAN_FILE]: xliff('de-DE', 'card') });
        git(repository, 'add', '-A');
        git(repository, 'commit', '-q', '-m', 'Xliff Translations');
        git(repository, 'remote', 'add', 'origin', origin);
        git(repository, 'push', '-q', '-u', 'origin', 'main');
        return repository;
    },
    async run(vs, { target, git, writeFiles }) {
        await vs.statusBarItem('main').waitFor({ timeout: 90000 });
        await vs.wait(2000);

        // Let XLIFF Sync write the German file in its own format first, so the recorded sync adds
        // the new units and nothing else
        await vs.runCommand('Synchronize Translation Units', 'Synchronize Translation Units', { show: false });
        await vs.wait(4000);
        if (git(target, 'status', '--porcelain').trim()) {
            git(target, 'commit', '-q', '-a', '--amend', '--no-edit');
            git(target, 'push', '-q', '-f', 'origin', 'main');
        }
        await vs.page.keyboard.press('Control+K');
        await vs.page.keyboard.press('Control+W');

        // The developer's change: a new field, and the base file the build regenerated
        writeFiles(target, {
            'src/ContosoCustomer.Table.al': CUSTOMER_TABLE(true),
            'src/ContosoCustomerCard.Page.al': CUSTOMER_CARD(true),
            [BASE_FILE]: xliff('en-US', 'rating')
        });
        git(target, 'add', 'src');
        // The table stays open behind the staged diff, which closes once its change is committed
        await vs.openFile('src/ContosoCustomer.Table.al');
        await vs.page.keyboard.press('Control+Shift+G');
        const staged = vs.treeItem('ContosoCustomer.Table.al', '.scm-view');
        await staged.waitFor({ timeout: 30000 });
        await vs.treeItem('Contoso App.g.xlf', '.scm-view').waitFor({ timeout: 30000 });
        await staged.click();
        await vs.wait(2500);

        await vs.startRecording();
        await vs.wait(1000);
        await vs.click(vs.page.locator('.scm-view .scm-editor').first(), { anchor: 'left', offsetX: 60 });
        await vs.wait(300);
        await vs.type('Add customer rating field');
        await vs.wait(400);
        await vs.press('Control+Enter');
        await vs.statusBarItem('Committed translation changes').waitFor({ timeout: 60000 });
        await vs.wait(1100);
        await vs.click(vs.treeItem('Xliff Translations', '.part.sidebar'), { anchor: 'left', offsetX: 70 });
        await vs.wait(700);
        await vs.click(vs.treeItem('Contoso App.de-DE.xlf', '.part.sidebar'), { anchor: 'left', offsetX: 60 });
        await vs.wait(3000);
        await vs.stopRecording();
    }
});
