# Keep Gemini's legacy view/action keys; Ellen has independent selections.
function Initialize-GeminiCharacterPreferences($Saved) {
  $script:prefs.character=if($Saved.character-eq 'ellen'){'ellen'}else{'gemini'}
  $script:prefs.ellenView=if($Saved.ellenView-in @('bust','full','chibi')){$Saved.ellenView}else{'bust'}
  $script:prefs.ellenAction=if($Saved.ellenAction-in @('idle','wave','happy','think','sleep')){$Saved.ellenAction}else{'idle'}
}
function Get-GeminiCharacterView {
  if($script:prefs.character-eq 'ellen'){return $script:prefs.ellenView}
  return $script:prefs.view
}
function Get-GeminiCharacterAction {
  if($script:prefs.character-eq 'ellen'){return $script:prefs.ellenAction}
  return $script:prefs.action
}
function Get-GeminiCharacterBitmap([string]$Pose) {
  if($script:prefs.character-eq 'ellen'){if($script:ellenImages){return $script:ellenImages[(Get-GeminiCharacterView)]}}
  elseif($script:images){return $script:images[($script:prefs.view+'-'+$Pose)]}
}
