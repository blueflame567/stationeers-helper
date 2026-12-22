# Refresh numeric recipe data using a local copy of the game.
param([Parameter(Mandatory)][string]$GameDirectory)
$ErrorActionPreference = 'Stop'
$path = Join-Path $GameDirectory 'rocketstation_Data/StreamingAssets/Data/rocketmanufactory.xml'
[xml]$catalog = Get-Content -LiteralPath $path -Raw
$recipes = [ordered]@{}
foreach ($entry in $catalog.GameData.RocketManufactoryRecipes.RecipeData) {
    $cost = [ordered]@{}
    foreach ($material in $entry.Recipe.ChildNodes) {
        if ($material.Name -notin 'Time','Energy' -and [double]$material.InnerText -gt 0) {
            $cost[$material.Name] = [double]$material.InnerText
        }
    }
    $recipes[$entry.PrefabName] = $cost
}
if ($recipes.Count -eq 0) { throw 'No recipes found' }
$target = Join-Path $PSScriptRoot '../src/rocket/recipes.json'
$recipes | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $target -Encoding utf8NoBOM
