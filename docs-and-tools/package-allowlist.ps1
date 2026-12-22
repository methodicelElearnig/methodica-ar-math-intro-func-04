#Requires -Version 7.0
<#
.SYNOPSIS
    THE ALLOWLIST: the single definition of what a deployment package contains.

.DESCRIPTION
    Dot-sourced by build-package.ps1 and verify-package.ps1. It is not runnable on
    its own and produces no output.

    ⚠️ This is an ALLOWLIST and must never become a denylist. docs-and-tools/ holds
    kata-api-key.txt, so a denylist with one missing entry publishes a live API key.
    A file ships only if a rule here says it does.

    ⚠️ EDIT THIS FILE AND NOTHING ELSE when what ships changes. The builder and the
    verifier both read it, which is what stops a package from being built to one
    definition and checked against another.

        build-package.ps1   — copies exactly the files Test-Ships accepts
        verify-package.ps1  — asserts the package IS exactly those files

    This file never ships: docs-and-tools/ is excluded wholesale, and *.ps1 twice over.

.NOTES
    Copied 29.11.26 from methodica-math-intro-func-02 (itself func-01 / liquid-uses-01 / percent-07 / ratio-01).
    methodica-ar-math-intro-func-04 ships metadata/, unit-js/, unit-css/ and unit-assets/ (fonts, images,
    clips, narration). A component folder ships index.html and script.js only: everything else of a part
    is shared. Never shipped: index_dev.html, _test/, docs-and-tools/, the root index.html (§5.2).
#>

# ── Directories that never contribute a single file, whatever is inside them ──
$ExcludeTopLevel = @('_test', 'docs-and-tools', 'metadata-from', '.git', 'translation', '.claude', 'deployments', 'QA')

# ── File names that never ship, wherever they appear ──
$ExcludeNames = @('index_dev.html', 'nav_dev.html', 'README.md', 'CLAUDE.md', '.gitignore', '.gitattributes', '.DS_Store', 'desktop.ini', 'Thumbs.db')

# ── Extensions that never ship ──
$ExcludeExt = @('.ps1', '.log')

# ── Any path segment starting with an underscore is a SOURCE, not a deliverable.
#    _test/ and assets/video/_source-originals/ both use this convention. ──
$ExcludeUnderscoreSegment = $true

# ── What each shipped area contributes ──
# Nothing at the root ships (rule, 28.09.26): the platforms launch each COMPONENT by its own
# link (Kata's hostedContentRef = …/<component>/index.html) and never the unit root. The repo's
# root index.html is a local convenience only — keep it out of every package.
$RootFiles = @()

$UnitDirs = @{
    'metadata'    = '*.json'             # unit + per-component catalogue records
    'unit-js'     = '*.js'               # the shared layer (its README.md excluded above)
    'unit-css'    = '*.css'              # the shared stylesheets (styles, motion)
    'unit-assets' = '*'                  # fonts, img, video, sounds
}

# Inside a component folder: index.html, plus everything under css/, js/ and assets/ (docs/ never ships).
$ComponentFiles = @('index.html', 'script.js')
$ComponentDirs  = @()
$ComponentGlob  = 'methodica-ar-math-intro-func-04-[0-9][0-9]'

# ── Hygiene: if any of these turn up INSIDE a package, it is unsafe to upload ──
$SecretPatterns = @('*key*', '*.ps1', '*.log', '*.py', '*.pptx', '*.xlf', '*.xlsx', 'index_dev.html', 'nav_dev.html', 'README.md', 'CLAUDE.md', 'decisions.md', 'asset-corrections.md', '.git*', '_*')

# ── Files a package may contain that are NOT copied from the tree ──
$PackageOnlyFiles = @('DEPLOY.md')

<#
.SYNOPSIS
    Does this repo-relative path (forward slashes) belong in a deployment package?
#>
function Test-Ships([string] $rel) {
    $segs = $rel.Split('/')
    if ($segs[0] -in $ExcludeTopLevel)                 { return $false }
    if ($segs[-1] -in $ExcludeNames)                   { return $false }
    if ([IO.Path]::GetExtension($rel) -in $ExcludeExt) { return $false }
    if ($ExcludeUnderscoreSegment -and ($segs | Where-Object { $_.StartsWith('_') })) { return $false }

    if ($segs.Count -eq 1) { return $segs[0] -in $RootFiles }

    if ($UnitDirs.ContainsKey($segs[0])) {
        $glob = $UnitDirs[$segs[0]]
        if ($glob -eq '*') { return $true }              # unit-assets/: everything, at any depth
        return ($segs.Count -eq 2 -and $segs[1] -like $glob)
    }

    if ($segs[0] -like $ComponentGlob) {
        if ($segs.Count -eq 2) { return $segs[1] -in $ComponentFiles }
        return ($segs[1] -in $ComponentDirs)             # assets/ at any depth
    }
    return $false
}

<#
.SYNOPSIS
    Every repo-relative path in $root that ships, sorted.
#>
function Get-ShippableFiles([string] $root) {
    Get-ChildItem -LiteralPath $root -Recurse -File -Force |
        ForEach-Object { [IO.Path]::GetRelativePath($root, $_.FullName).Replace('\', '/') } |
        Where-Object { Test-Ships $_ } |
        Sort-Object
}

<#
.SYNOPSIS
    Secret/dev files present in a package. Anything returned makes it unsafe to upload.
#>
function Get-HygieneHits([string[]] $rels) {
    $hits = @()
    foreach ($pat in $SecretPatterns) {
        $hits += @($rels | Where-Object {
            $_.Split('/')[-1] -like $pat -or ($_.Split('/') | Where-Object { $_ -like $pat })
        })
    }
    @($hits | Sort-Object -Unique | Where-Object { $_ -notin $PackageOnlyFiles })
}
