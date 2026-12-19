#Requires -Version 5.1
Add-Type -AssemblyName PresentationFramework

# --- XAML for the UI (Widescreen Two-Column Layout) ---
[xml]$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="CS2 Crosshair Extractor" Height="780" Width="1150" MinHeight="680" MinWidth="850"
        WindowStartupLocation="CenterScreen" ResizeMode="CanResizeWithGrip">
    <Grid Margin="15">
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto"/>  <!-- Description -->
            <RowDefinition Height="*"/>     <!-- Main Two-Column Content -->
            <RowDefinition Height="Auto"/>  <!-- Exec Command -->
            <RowDefinition Height="Auto"/>  <!-- StatusBar -->
        </Grid.RowDefinitions>

        <TextBlock Grid.Row="0" TextWrapping="Wrap" Margin="0,0,0,12" FontSize="13" LineHeight="18">
            Paste a current CS2 crosshair code (CS...) to decode its cl_* commands, customize optional echo/chat lines, edit the output on the right, and save as a CFG file.
        </TextBlock>

        <!-- Main Content: Left = Steps & Options, Right = Editable Output -->
        <Grid Grid.Row="1">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="1.15*" MinWidth="380"/>
                <ColumnDefinition Width="14"/>
                <ColumnDefinition Width="1*" MinWidth="360"/>
            </Grid.ColumnDefinitions>

            <!-- Left Column: Steps & Optional Fields -->
            <Grid Grid.Column="0" Margin="0,0,6,0">
                <Grid.RowDefinitions>
                    <RowDefinition Height="*"/>
                    <RowDefinition Height="Auto"/>
                </Grid.RowDefinitions>

                <ScrollViewer Grid.Row="0" VerticalScrollBarVisibility="Auto" Padding="0,0,4,0">
                    <StackPanel Orientation="Vertical">
                        <Label Content="Step 1: Paste your CS2 crosshair code:" FontWeight="Bold"/>
                        <TextBox x:Name="CrosshairCodeInputTextBox" FontFamily="Consolas" Padding="4" Margin="0,2,0,10"
                                 ToolTip="Paste a current CS2 crosshair code starting with CS (46 characters total)."/>

                        <Label Content="Step 2: Enter a name for your crosshair CFG file:" FontWeight="Bold"/>
                        <TextBlock TextWrapping="Wrap" FontSize="11" Margin="0,-2,0,2" FontStyle="Italic">
                            (Avoid spaces or special characters if you plan to use this CFG in an 'alias' or 'bind' command.)
                        </TextBlock>
                        <TextBox x:Name="FilenameTextBox" Padding="4" Margin="0,2,0,10" ToolTip="Example: my_awesome_crosshair"/>

                        <Label Content="Step 3: Optional Fields" FontWeight="Bold"/>
                        <TextBlock TextWrapping="Wrap" FontSize="11" Margin="0,-2,0,4" FontStyle="Italic">
                            (Feel free to leave any fields blank. Changes update the output automatically.)
                        </TextBlock>

                        <Grid Margin="0,2,0,10">
                            <Grid.ColumnDefinitions>
                                <ColumnDefinition Width="Auto"/>
                                <ColumnDefinition Width="*"/>
                            </Grid.ColumnDefinitions>
                            <Grid.RowDefinitions>
                                <RowDefinition Height="Auto"/>
                                <RowDefinition Height="Auto"/>
                                <RowDefinition Height="Auto"/>
                                <RowDefinition Height="Auto"/>
                                <RowDefinition Height="Auto"/>
                            </Grid.RowDefinitions>

                            <Label Grid.Row="0" Grid.Column="0" Content="Resolution:" VerticalAlignment="Center" Margin="0,2,10,2"/>
                            <TextBox x:Name="ResolutionTextBox" Grid.Row="0" Grid.Column="1" VerticalAlignment="Center" Padding="3" Margin="0,2,0,2"
                                     ToolTip="(echoes to the console) Pre-filled with x&lt;height&gt; from the code; add the width in front if desired."/>

                            <Label Grid.Row="1" Grid.Column="0" Content="say_team:" VerticalAlignment="Center" Margin="0,2,10,2"/>
                            <TextBox x:Name="SayTeamTextBox" Grid.Row="1" Grid.Column="1" VerticalAlignment="Center" Padding="3" Margin="0,2,0,2"
                                     ToolTip="Sends this message to team chat when the CFG is executed."/>

                            <Label Grid.Row="2" Grid.Column="0" Content="setpos:" VerticalAlignment="Center" Margin="0,2,10,2"/>
                            <TextBox x:Name="SetPosTextBox" Grid.Row="2" Grid.Column="1" VerticalAlignment="Center" Padding="3" Margin="0,2,0,2"
                                     ToolTip="(echoes to the console) setpos and setang commands for a lineup."/>

                            <Label Grid.Row="3" Grid.Column="0" Content="How to line up:" VerticalAlignment="Center" Margin="0,2,10,2"/>
                            <TextBox x:Name="HowToLineUpTextBox" Grid.Row="3" Grid.Column="1" VerticalAlignment="Center" Padding="3" Margin="0,2,0,2"
                                     ToolTip="(echoes to the console) Lineup instructions."/>

                            <Label Grid.Row="4" Grid.Column="0" Content="How to throw:" VerticalAlignment="Center" Margin="0,2,10,2"/>
                            <TextBox x:Name="HowToThrowTextBox" Grid.Row="4" Grid.Column="1" VerticalAlignment="Center" Padding="3" Margin="0,2,0,2"
                                     ToolTip="(echoes to the console) Throw instructions (e.g. Jump-Throw)."/>
                        </Grid>

                        <StackPanel Orientation="Horizontal" Margin="0,6,0,8">
                            <Button x:Name="GeneratePreviewButton" Content="Decode &amp; Reset Output" Padding="10,6" Margin="0,0,8,0" FontWeight="SemiBold"
                                    ToolTip="Re-decode the code and overwrite any manual edits in the right-hand output box."/>
                            <Button x:Name="SaveCfgButton" Content="Save CFG File" Padding="12,6" FontWeight="Bold"/>
                        </StackPanel>
                    </StackPanel>
                </ScrollViewer>

                <!-- Bottom-Right Clear Button in Left Section -->
                <DockPanel Grid.Row="1" LastChildFill="False" Margin="0,8,4,0">
                    <Button x:Name="ClearAllButton" DockPanel.Dock="Right" Content="Clear All Fields" Padding="10,5"
                            ToolTip="Clear all input fields and reset the generated output."/>
                </DockPanel>
            </Grid>

            <GridSplitter Grid.Column="1" Width="5" HorizontalAlignment="Center" VerticalAlignment="Stretch" Background="#DDD"/>

            <!-- Right Column: Editable Output Field -->
            <DockPanel Grid.Column="2" LastChildFill="True">
                <Label DockPanel.Dock="Top" Content="Generated CFG Output (Editable):" FontWeight="Bold" Margin="0,0,0,4"/>
                <TextBlock DockPanel.Dock="Top" TextWrapping="Wrap" FontSize="11" FontStyle="Italic" Margin="0,0,0,6">
                    Updates automatically as you fill left-side fields. Manual edits here are preserved unless you click "Decode &amp; Reset Output".
                </TextBlock>
                <TextBox x:Name="OutputTextBox" IsReadOnly="False" AcceptsReturn="True" AcceptsTab="True"
                         VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Auto"
                         TextWrapping="NoWrap" FontFamily="Consolas" FontSize="12" Padding="6"
                         ToolTip="Edit the generated CFG commands directly before saving."/>
            </DockPanel>
        </Grid>

        <!-- Bottom Section: Exec Command & Status -->
        <StackPanel Grid.Row="2" Orientation="Vertical" Margin="0,12,0,0">
            <Label Content="Console command to apply this crosshair in CS2:" FontWeight="Bold" Padding="0,0,0,2"/>
            <TextBox x:Name="ExecCommandTextBox" IsReadOnly="True" FontFamily="Consolas" Background="#EEE" Padding="4"
                     Text="Save a file to see the command." ToolTip="Select this text and press Ctrl+C to copy."/>
        </StackPanel>

        <StatusBar Grid.Row="3" Margin="0,10,0,0">
            <StatusBarItem>
                <TextBlock x:Name="StatusTextBlock" Text="Ready."/>
            </StatusBarItem>
        </StatusBar>
    </Grid>
</Window>
"@

# --- Decoder & ConVar Helpers (Matches G(e) and L(e) for current CS... codes) ---
$Alphabet = "ABCDEFGHJKLMNOPQRSTUVWXYZabcdefhijkmnopqrstuvwxyz23456789"
$Base     = [bigint]$Alphabet.Length
$ByteLen  = 32

function Get-ByteSum {
    param([byte[]]$Bytes)
    $sum = 0
    foreach ($b in $Bytes) {
        $sum += [int]$b
    }
    return $sum
}

function Format-TwoDecimals {
    param([double]$Value)
    return ([math]::Round($Value, 2)).ToString([System.Globalization.CultureInfo]::InvariantCulture)
}

function Decode-CurrentCrosshairCode {
    param([string]$Code)

    $o = $Code.Trim()
    # Matches JS /^CS\S{44}$/ (46 chars total: "CS" + 44 non-whitespace chars)
    if ($o -notmatch '^CS\S{44}$') {
        return $null
    }

    [bigint]$t = 0
    for ($i = $o.Length - 1; $i -ge 2; $i--) {
        $h = $Alphabet.IndexOf($o[$i])
        if ($h -lt 0) { return $null }
        $t = ($t * $Base) + [bigint]$h
    }

    if (($t -shr ($ByteLen * 8)) -ne 0) {
        return $null
    }

    [byte[]]$r = New-Object byte[] $ByteLen
    for ($i = $ByteLen - 1; $i -ge 0; $i--) {
        $r[$i] = [byte]($t -band 0xff)
        $t = $t -shr 8
    }

    $n = [int]$r[2] -bor ([int]$r[3] -shl 8)
    $checksum = (Get-ByteSum -Bytes $r[1..($ByteLen - 1)]) % 256
    if ($checksum -lt 0) { $checksum += 256 }

    if ($r[1] -ne 1 -or $n -eq 0 -or [int]$r[0] -ne $checksum) {
        return $null
    }

    [uint32]$a = ([uint32]$r[18]) -bor
                 ([uint32]$r[19] -shl 8) -bor
                 ([uint32]$r[20] -shl 16) -bor
                 ([uint32]$r[21] -shl 24)

    $rawS = ([int]$r[14]) -bor ([int]$r[15] -shl 8)
    $s = ([int]($rawS -shl 16)) -shr 16

    return [pscustomobject]@{
        screenHeight    = [Math]::Max(240, $n)
        style           = [Math]::Min(9, ([int]$r[4] -band 31))
        followRecoil    = (([int]$r[4] -band 32) -ne 0)
        dot             = (([int]$r[4] -band 64) -ne 0)
        tStyle          = (([int]$r[4] -band 128) -ne 0)
        outlineMode     = [Math]::Min(2, ([int]$r[13] -shr 6))
        gap             = [Math]::Min(3840, [Math]::Max(-3840, $s))
        thickness       = [Math]::Min(32, ([int]$r[13] -band 63))
        length          = [int]$r[16]
        spreadLimit     = [int]$r[17]
        color           = @([int]$r[5], [int]$r[6], [int]$r[7], [int]$r[8])
        outlineColor    = @([int]$r[9], [int]$r[10], [int]$r[11], [int]$r[12])
        splitDistance   = [int]($a -band 127)
        innerSplitAlpha = ([Math]::Min(100, [int](($a -shr 7) -band 127))) / 100.0
        outerSplitAlpha = ([Math]::Min(70, [int](($a -shr 14) -band 127))) / 100.0 + 0.3
        splitRatio      = ([Math]::Min(100, [int](($a -shr 21) -band 127))) / 100.0
        scopeUsesColor  = ((($a -shr 28) -band 1) -ne 0)
        scopeDotScale   = ([Math]::Min(190, [int]$r[22])) / 100.0 + 0.1
    }
}

function Get-CrosshairConVars {
    param([pscustomobject]$d)

    return @(
        "cl_crosshair_drawoutline $($d.outlineMode)"
        "cl_crosshair_dynamic_maxdist_splitratio $(Format-TwoDecimals $d.splitRatio)"
        "cl_crosshair_dynamic_splitalpha_innermod $(Format-TwoDecimals $d.innerSplitAlpha)"
        "cl_crosshair_dynamic_splitalpha_outermod $(Format-TwoDecimals $d.outerSplitAlpha)"
        "cl_crosshair_dynamic_splitdist $($d.splitDistance)"
        "cl_crosshair_dynamic_spread_limit $($d.spreadLimit)"
        "cl_crosshair_gap $($d.gap)"
        "cl_crosshair_length $($d.length)"
        "cl_crosshair_recoil $([int][bool]$d.followRecoil)"
        "cl_crosshair_t $([int][bool]$d.tStyle)"
        "cl_crosshair_thickness $($d.thickness)"
        "cl_crosshaircolor_a $($d.color[3])"
        "cl_crosshaircolor_b $($d.color[2])"
        "cl_crosshaircolor_g $($d.color[1])"
        "cl_crosshaircolor_r $($d.color[0])"
        "cl_crosshairdot $([int][bool]$d.dot)"
        "cl_crosshairoutline_a $($d.outlineColor[3])"
        "cl_crosshairoutline_b $($d.outlineColor[2])"
        "cl_crosshairoutline_g $($d.outlineColor[1])"
        "cl_crosshairoutline_r $($d.outlineColor[0])"
        "cl_crosshairstyle $($d.style)"
        "cl_ironsight_usecrosshaircolor $([int][bool]$d.scopeUsesColor)"
        "cl_ironsight_dot_scale $(Format-TwoDecimals $d.scopeDotScale)"
    )
}

function Build-CfgLines {
    param(
        [pscustomobject]$Decoded,
        [string]$CrosshairCode,
        [string]$CfgBaseName,
        [string]$Resolution,
        [string]$SayTeamMessage,
        [string]$SetPos,
        [string]$HowToLineUp,
        [string]$HowToThrow
    )

    $displayName = if ([string]::IsNullOrWhiteSpace($CfgBaseName)) { "crosshair" } else { ($CfgBaseName -replace '\.cfg$', '') }
    $lines = [System.Collections.Generic.List[string]]::new()

    if (-not [string]::IsNullOrWhiteSpace($SayTeamMessage)) {
        $cleanSayTeam = $SayTeamMessage.Trim('"')
        $lines.Add("say_team `"$cleanSayTeam`"")
    }

    $lines.Add('echoln "       "')
    $lines.Add("echoln `"Crosshair: $displayName`"")
    if (-not [string]::IsNullOrWhiteSpace($CrosshairCode)) {
        $cleanCode = $CrosshairCode.Trim('"')
        $lines.Add("echoln `"Code: $cleanCode`"")
    }
    if (-not [string]::IsNullOrWhiteSpace($Resolution)) {
        $cleanResolution = $Resolution.Trim('"')
        $lines.Add("echoln `"Resolution: $cleanResolution`"")
    }
    if (-not [string]::IsNullOrWhiteSpace($SetPos)) {
        $cleanSetPos = $SetPos.Trim('"')
        $lines.Add("echoln `"$cleanSetPos`"")
    }
    if (-not [string]::IsNullOrWhiteSpace($HowToLineUp)) {
        $cleanHowToLineUp = $HowToLineUp.Trim('"')
        $lines.Add("echoln `"Lineup: $cleanHowToLineUp`"")
    }
    if (-not [string]::IsNullOrWhiteSpace($HowToThrow)) {
        $cleanHowToThrow = $HowToThrow.Trim('"')
        $lines.Add("echoln `"How: $cleanHowToThrow`"")
    }
    $lines.Add('echoln "       "')

    foreach ($cvarLine in (Get-CrosshairConVars -d $Decoded)) {
        $lines.Add($cvarLine)
    }

    return $lines
}

# --- Create UI from XAML ---
$reader = (New-Object System.Xml.XmlNodeReader $xaml)
try {
    $Window = [Windows.Markup.XamlReader]::Load($reader)
} catch {
    Write-Error "Error loading XAML: $($_.Exception.Message)"
    [System.Windows.MessageBox]::Show("Error loading XAML UI.`n`n$($_.Exception.Message)", "XAML Load Error", "OK", "Error")
    exit 1
}

# --- Get UI Elements ---
$CrosshairCodeInputTextBox = $Window.FindName("CrosshairCodeInputTextBox")
$FilenameTextBox          = $Window.FindName("FilenameTextBox")
$ResolutionTextBox        = $Window.FindName("ResolutionTextBox")
$SayTeamTextBox           = $Window.FindName("SayTeamTextBox")
$SetPosTextBox            = $Window.FindName("SetPosTextBox")
$HowToLineUpTextBox       = $Window.FindName("HowToLineUpTextBox")
$HowToThrowTextBox      = $Window.FindName("HowToThrowTextBox")
$GeneratePreviewButton    = $Window.FindName("GeneratePreviewButton")
$SaveCfgButton            = $Window.FindName("SaveCfgButton")
$ClearAllButton           = $Window.FindName("ClearAllButton")
$OutputTextBox            = $Window.FindName("OutputTextBox")
$ExecCommandTextBox       = $Window.FindName("ExecCommandTextBox")
$StatusTextBlock          = $Window.FindName("StatusTextBlock")

# --- Live Update State Guards ---
$script:SuppressAutoUpdate = $false
$script:UserEditedOutput   = $false
$script:LastDecodedCode    = ""
$script:LastDecodedObject  = $null

function Sync-OutputPreview {
    param(
        [switch]$ForceReset,
        [switch]$ShowModalErrors
    )

    $code = $CrosshairCodeInputTextBox.Text.Trim()
    if ([string]::IsNullOrWhiteSpace($code)) {
        $script:LastDecodedCode = ""
        $script:LastDecodedObject = $null
        if ($ForceReset -or -not $script:UserEditedOutput) {
            $script:SuppressAutoUpdate = $true
            $OutputTextBox.Text = ""
            $script:SuppressAutoUpdate = $false
            $script:UserEditedOutput = $false
        }
        $StatusTextBlock.Text = "Paste a CS2 crosshair code in Step 1 to begin."
        if ($ShowModalErrors) {
            [System.Windows.MessageBox]::Show("Please paste a CS2 crosshair code in Step 1.", "Input Missing", "OK", "Warning")
            $CrosshairCodeInputTextBox.Focus()
        }
        return $false
    }

    if ($code -ne $script:LastDecodedCode) {
        $decoded = Decode-CurrentCrosshairCode -Code $code
        if ($null -eq $decoded) {
            $script:LastDecodedCode = ""
            $script:LastDecodedObject = $null
            $StatusTextBlock.Text = "Waiting for a valid 46-character CS... code with matching checksum."
            if ($ShowModalErrors) {
                [System.Windows.MessageBox]::Show("Could not decode the crosshair code. Make sure it is a valid current code (CS followed by 44 characters) with a matching checksum.", "Decode Error", "OK", "Error")
            }
            return $false
        }

        $script:LastDecodedCode = $code
        $script:LastDecodedObject = $decoded

        # Pre-fill Resolution with x<height> unless the user entered a custom non-x<digits> resolution
        $currentRes = $ResolutionTextBox.Text.Trim()
        if ([string]::IsNullOrWhiteSpace($currentRes) -or ($currentRes -match '^x\d+$')) {
            $script:SuppressAutoUpdate = $true
            $ResolutionTextBox.Text = "x$($decoded.screenHeight)"
            $script:SuppressAutoUpdate = $false
        }
    }

    if ($null -eq $script:LastDecodedObject) {
        return $false
    }

    if ($ForceReset) {
        $script:UserEditedOutput = $false
    }

    if (-not $script:UserEditedOutput) {
        $lines = Build-CfgLines `
            -Decoded $script:LastDecodedObject `
            -CrosshairCode $code `
            -CfgBaseName $FilenameTextBox.Text `
            -Resolution $ResolutionTextBox.Text.Trim() `
            -SayTeamMessage $SayTeamTextBox.Text.Trim() `
            -SetPos $SetPosTextBox.Text.Trim() `
            -HowToLineUp $HowToLineUpTextBox.Text.Trim() `
            -HowToThrow $HowToThrowTextBox.Text.Trim()

        $script:SuppressAutoUpdate = $true
        $OutputTextBox.Text = ($lines -join [Environment]::NewLine)
        $script:SuppressAutoUpdate = $false
        $StatusTextBlock.Text = "Live preview updated (stored height: $($script:LastDecodedObject.screenHeight)px)."
    } else {
        $StatusTextBlock.Text = "Manual output edits preserved. Click 'Decode & Reset Output' to regenerate from fields."
    }

    return $true
}

# --- Wire Up Live TextChanged Handlers ---
$onInputChanged = {
    if (-not $script:SuppressAutoUpdate) {
        Sync-OutputPreview | Out-Null
    }
}

foreach ($tb in @(
    $CrosshairCodeInputTextBox,
    $FilenameTextBox,
    $ResolutionTextBox,
    $SayTeamTextBox,
    $SetPosTextBox,
    $HowToLineUpTextBox,
    $HowToThrowTextBox
)) {
    $tb.Add_TextChanged($onInputChanged)
}

$OutputTextBox.Add_TextChanged({
    if (-not $script:SuppressAutoUpdate) {
        $script:UserEditedOutput = $true
        $StatusTextBlock.Text = "Output edited manually (live overwrite paused)."
    }
})

# --- Explicit Decode & Reset Button ---
$GeneratePreviewButton.Add_Click({
    Sync-OutputPreview -ForceReset -ShowModalErrors | Out-Null
})

# --- Clear All Fields Button ---
$ClearAllButton.Add_Click({
    $script:SuppressAutoUpdate = $true
    $CrosshairCodeInputTextBox.Text = ""
    $FilenameTextBox.Text = ""
    $ResolutionTextBox.Text = ""
    $SayTeamTextBox.Text = ""
    $SetPosTextBox.Text = ""
    $HowToLineUpTextBox.Text = ""
    $HowToThrowTextBox.Text = ""
    $OutputTextBox.Text = ""
    $ExecCommandTextBox.Text = "Save a file to see the command."
    $script:LastDecodedCode = ""
    $script:LastDecodedObject = $null
    $script:UserEditedOutput = $false
    $script:SuppressAutoUpdate = $false
    $StatusTextBlock.Text = "All fields cleared."
    $CrosshairCodeInputTextBox.Focus()
})

# --- Save Editable Output to CFG ---
$SaveCfgButton.Add_Click({
    $cfgBaseName = $FilenameTextBox.Text
    if ([string]::IsNullOrWhiteSpace($cfgBaseName)) {
        $StatusTextBlock.Text = "Error: Filename for Step 2 is empty."
        [System.Windows.MessageBox]::Show("Please enter a filename for the CFG in Step 2.", "Filename Missing", "OK", "Warning")
        $FilenameTextBox.Focus()
        return
    }

    $cfgFilenameWithExt = if ($cfgBaseName -match '\.cfg$') { $cfgBaseName } else { "$cfgBaseName.cfg" }
    $invalidOsCharsPattern = "[{0}]" -f ([regex]::Escape([System.IO.Path]::GetInvalidFileNameChars() -join ''))
    if ($cfgFilenameWithExt -match $invalidOsCharsPattern) {
        $StatusTextBlock.Text = "Error: Filename contains characters not allowed by the OS."
        [System.Windows.MessageBox]::Show("The filename contains characters not allowed by the operating system.", "Invalid OS Filename", "OK", "Warning")
        $FilenameTextBox.Focus()
        return
    }

    if ([string]::IsNullOrWhiteSpace($OutputTextBox.Text) -and -not [string]::IsNullOrWhiteSpace($CrosshairCodeInputTextBox.Text)) {
        $null = Sync-OutputPreview -ForceReset -ShowModalErrors
        if ([string]::IsNullOrWhiteSpace($OutputTextBox.Text)) { return }
    }

    if ([string]::IsNullOrWhiteSpace($OutputTextBox.Text)) {
        $StatusTextBlock.Text = "Error: Output box is empty."
        [System.Windows.MessageBox]::Show("There is no output content to save.", "Empty Output", "OK", "Warning")
        return
    }

    try {
        $targetDirectory = $PSScriptRoot
        if ([string]::IsNullOrEmpty($targetDirectory)) {
            $targetDirectory = (Get-Location).Path
        }

        $outputPath = Join-Path -Path $targetDirectory -ChildPath $cfgFilenameWithExt
        $utf8NoBomEncoding = New-Object System.Text.UTF8Encoding $false
        $linesToSave = $OutputTextBox.Text -split "`r?`n"
        [System.IO.File]::WriteAllLines($outputPath, $linesToSave, $utf8NoBomEncoding)

        $StatusTextBlock.Text = "Successfully saved to: $outputPath"
        [System.Windows.MessageBox]::Show("Crosshair config saved as:`n$outputPath", "Success", "OK", "Information")

        $cfgPattern = [regex]"(?i)(.*[\\/]cfg[\\/])(.*)"
        $match = $cfgPattern.Match($outputPath)
        if ($match.Success) {
            $execFilePart = ($match.Groups[2].Value -replace '\.cfg$', '').Trim('"')
            $ExecCommandTextBox.Text = "exec `"$execFilePart`""
        } else {
            $ExecCommandTextBox.Text = "Script not in a 'cfg' subfolder. Cannot generate exec command."
        }
    } catch {
        $detailedErrorMessage = "Error saving file: $($_.Exception.Message)"
        $StatusTextBlock.Text = "Error saving file. See details in message box."
        [System.Windows.MessageBox]::Show($detailedErrorMessage, "File Save Error", "OK", "Error")
    }
})

# --- Show the Window ---
try {
    $Window.ShowDialog() | Out-Null
} catch {
    Write-Error "Error displaying window: $($_.Exception.Message)"
    [System.Windows.MessageBox]::Show("An error occurred displaying the UI.`n`n$($_.Exception.Message)", "UI Error", "OK", "Error")
}
