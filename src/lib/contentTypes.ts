// Site documents and localized globals consumed by Cygnus.

export interface Config {
    globals: {
        navigation: Navigation
        footer: Footer
        "cookie-banner": CookieBanner
        subscriptionConfig: SubscriptionConfig
        checkout: Checkout
        licenses: License
        "license-dialogs": LicenseDialog
        "license-toasts": LicenseToast
        errors: Error
    }
}

export interface Media {
    id: number
    alt: string
    href?: string | null
    updatedAt: string
    createdAt: string
    url?: string | null
    thumbnailURL?: string | null
    filename?: string | null
    mimeType?: string | null
    filesize?: number | null
    width?: number | null
    height?: number | null
    focalX?: number | null
    focalY?: number | null
}

export interface Page {
    id: number
    title: string
    /**
     * Enable this to use a custom URL slug instead of one of the predefined pages.
     */
    customPage?: boolean | null
    slug?:
        | (
              | "main"
              | "jobs"
              | "blog"
              | "blog-details"
              | "features"
              | "about-us"
              | "legal-notice"
              | "privacy"
              | "terms"
              | "contact"
              | "actions"
              | "action-details"
              | "community-edition"
              | "enterprise-edition"
              | "pricing"
              | "subscription"
          )
        | null
    /**
     * Generated from the title when left empty. Predefined page slugs cannot be used.
     */
    customSlug?: string | null
    layout?:
        | (
              | {
                    badge?: string | null
                    badge_link?: string | null
                    heading: string
                    centered?: boolean | null
                    image?: (number | null) | Media
                    /**
                     * CSS color shown behind the hero image, for example #13102d or rgb(19, 16, 45).
                     */
                    imageBackground?: string | null
                    grainientColors?: {
                        color1?: string | null
                        color2?: string | null
                        color3?: string | null
                        backgroundColor?: string | null
                    }
                    texts?:
                        | {
                              text: string
                              id?: string | null
                          }[]
                        | null
                    buttons?:
                        | {
                              label: string
                              url: string
                              variant?: ("none" | "normal" | "outlined" | "filled") | null
                              id?: string | null
                          }[]
                        | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "hero"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    cardPlacement: "alternate" | "right" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    cards: {
                        label: string
                        title: string
                        description: string
                        mediaType: "image" | "playground"
                        image?: (number | null) | Media
                        playgroundUrl?: string | null
                        showImageBorder?: boolean | null
                        mask?: ("top" | "right" | "bottom" | "left")[] | null
                        bulletPoints?: string[] | null
                        link?: {
                            label?: string | null
                            url?: string | null
                        }
                        id?: string | null
                    }[]
                    id?: string | null
                    blockName?: string | null
                    blockType: "offsetCards"
                }
              | {
                    heading: string
                    subheading: string
                    label?: string | null
                    /**
                     * Syntax highlighting language. Defaults to Bash when left empty.
                     */
                    language?:
                        | (
                              | "bsl"
                              | "sdbl"
                              | "abap"
                              | "actionscript-3"
                              | "ada"
                              | "angular-html"
                              | "angular-ts"
                              | "apache"
                              | "apex"
                              | "apl"
                              | "applescript"
                              | "ara"
                              | "asciidoc"
                              | "razor"
                              | "asm"
                              | "astro"
                              | "ahk"
                              | "ahk2"
                              | "awk"
                              | "ballerina"
                              | "bat"
                              | "beancount"
                              | "berry"
                              | "bibtex"
                              | "bicep"
                              | "bird2"
                              | "blade"
                              | "c"
                              | "csharp"
                              | "cpp"
                              | "c3"
                              | "cadence"
                              | "cairo"
                              | "chapel"
                              | "clarity"
                              | "clojure"
                              | "soy"
                              | "cmake"
                              | "cobol"
                              | "codeowners"
                              | "codeql"
                              | "coffee"
                              | "common-lisp"
                              | "crystal"
                              | "css"
                              | "csv"
                              | "cue"
                              | "cypher"
                              | "d"
                              | "dart"
                              | "dax"
                              | "desktop"
                              | "diff"
                              | "docker"
                              | "dotenv"
                              | "dream-maker"
                              | "edge"
                              | "elixir"
                              | "elm"
                              | "emacs-lisp"
                              | "erb"
                              | "erlang"
                              | "fsharp"
                              | "fennel"
                              | "fish"
                              | "fluent"
                              | "fortran-fixed-form"
                              | "fortran-free-form"
                              | "gdresource"
                              | "gdscript"
                              | "gdshader"
                              | "genie"
                              | "po"
                              | "gherkin"
                              | "git-commit"
                              | "git-rebase"
                              | "gleam"
                              | "glimmer-js"
                              | "glimmer-ts"
                              | "glsl"
                              | "gn"
                              | "smalltalk"
                              | "gnuplot"
                              | "go"
                              | "graphql"
                              | "groovy"
                              | "hack"
                              | "handlebars"
                              | "hcl"
                              | "haskell"
                              | "haxe"
                              | "hjson"
                              | "hlsl"
                              | "html"
                              | "html-derivative"
                              | "http"
                              | "hurl"
                              | "hxml"
                              | "hy"
                              | "imba"
                              | "ini"
                              | "java"
                              | "javascript"
                              | "jinja"
                              | "jison"
                              | "json"
                              | "jsonl"
                              | "jsonc"
                              | "json5"
                              | "jsonnet"
                              | "jssm"
                              | "jsx"
                              | "julia"
                              | "just"
                              | "kdl"
                              | "kotlin"
                              | "kusto"
                              | "latex"
                              | "lean"
                              | "less"
                              | "liquid"
                              | "llvm"
                              | "log"
                              | "logo"
                              | "lua"
                              | "luau"
                              | "make"
                              | "markdown"
                              | "marko"
                              | "matlab"
                              | "mdc"
                              | "mdx"
                              | "mermaid"
                              | "mipsasm"
                              | "mojo"
                              | "moonbit"
                              | "move"
                              | "narrat"
                              | "nextflow"
                              | "nextflow-groovy"
                              | "nginx"
                              | "nim"
                              | "nix"
                              | "nsis"
                              | "nushell"
                              | "objective-c"
                              | "objective-cpp"
                              | "ocaml"
                              | "odin"
                              | "openscad"
                              | "org"
                              | "pascal"
                              | "perl"
                              | "php"
                              | "pkl"
                              | "plsql"
                              | "polar"
                              | "postcss"
                              | "powerquery"
                              | "powershell"
                              | "prisma"
                              | "prolog"
                              | "proto"
                              | "pug"
                              | "puppet"
                              | "purescript"
                              | "python"
                              | "qml"
                              | "qmldir"
                              | "qss"
                              | "r"
                              | "racket"
                              | "raku"
                              | "rbs"
                              | "regexp"
                              | "rel"
                              | "rst"
                              | "riscv"
                              | "coq"
                              | "ron"
                              | "rosmsg"
                              | "ruby"
                              | "haml"
                              | "rust"
                              | "sas"
                              | "sass"
                              | "scala"
                              | "scheme"
                              | "scss"
                              | "shaderlab"
                              | "shellscript"
                              | "shellsession"
                              | "smithy"
                              | "solidity"
                              | "sparql"
                              | "splunk"
                              | "sql"
                              | "ssh-config"
                              | "stata"
                              | "stylus"
                              | "surrealql"
                              | "svelte"
                              | "swift"
                              | "systemd"
                              | "system-verilog"
                              | "talonscript"
                              | "tasl"
                              | "tcl"
                              | "templ"
                              | "terraform"
                              | "tex"
                              | "toml"
                              | "tsv"
                              | "tsx"
                              | "turtle"
                              | "twig"
                              | "typescript"
                              | "ts-tags"
                              | "typespec"
                              | "typst"
                              | "v"
                              | "vala"
                              | "verilog"
                              | "vhdl"
                              | "viml"
                              | "vb"
                              | "vue"
                              | "vue-html"
                              | "vue-vine"
                              | "vyper"
                              | "wasm"
                              | "wit"
                              | "wenyan"
                              | "wgsl"
                              | "wikitext"
                              | "reg"
                              | "wolfram"
                              | "xml"
                              | "xsl"
                              | "yaml"
                              | "zenscript"
                              | "zig"
                          )
                        | null
                    code: string
                    id?: string | null
                    blockName?: string | null
                    blockType: "install"
                }
              | {
                    heading?: string | null
                    subheading?: string | null
                    cards: {
                        title: string
                        description: string
                        mediaType: "image" | "playground"
                        image?: (number | null) | Media
                        playgroundUrl?: string | null
                        link?: {
                            label?: string | null
                            url?: string | null
                        }
                        id?: string | null
                    }[]
                    id?: string | null
                    blockName?: string | null
                    blockType: "swipeCards"
                }
              | {
                    description: string
                    logos?:
                        | {
                              logo: number | Media
                              id?: string | null
                          }[]
                        | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "brand"
                }
              | {
                    sectionHeading?: string | null
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    items: {
                        question: string
                        answer: string
                        id?: string | null
                    }[]
                    id?: string | null
                    blockName?: string | null
                    blockType: "faq"
                }
              | {
                    heading: string
                    subheading: string
                    ctaLink: {
                        label: string
                        url: string
                    }
                    /**
                     * Colors of the soft glow behind the content. Several colors blend into a gradient from left to right.
                     */
                    glowColors?: ("pink" | "brand" | "aqua" | "blue" | "magenta" | "lime" | "yellow" | "neutral")[] | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "cta"
                }
              | {
                    title: string
                    texts?:
                        | {
                              text: string
                              id?: string | null
                          }[]
                        | null
                    buttons?:
                        | {
                              label: string
                              url: string
                              variant?: ("none" | "normal" | "outlined" | "filled") | null
                              id?: string | null
                          }[]
                        | null
                    mediaType: "image" | "playground"
                    image?: (number | null) | Media
                    playgroundUrl?: string | null
                    showCard?: boolean | null
                    showImageBorder?: boolean | null
                    imageMask?: ("top" | "right" | "bottom" | "left")[] | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "ctaImage"
                }
              | {
                    heading: string
                    searchPlaceholder: string
                    allLocationsLabel: string
                    allJobTypesLabel: string
                    allCategoriesLabel: string
                    noJobsFoundLabel: string
                    applicationHeading: string
                    applicationNameLabel: string
                    applicationNamePlaceholder: string
                    applicationEmailLabel: string
                    applicationEmailPlaceholder: string
                    applicationMessageLabel: string
                    applicationMessagePlaceholder: string
                    applicationSubmitLabel: string
                    id?: string | null
                    blockName?: string | null
                    blockType: "jobs"
                }
              | {
                    allCategoriesLabel: string
                    recentPostsLabel: string
                    /**
                     * {minutes} is replaced with the estimated reading time.
                     */
                    readingTimeLabel: string
                    noPostsLabel: string
                    loadMoreLabel: string
                    loadingLabel: string
                    id?: string | null
                    blockName?: string | null
                    blockType: "blog"
                }
              | {
                    heading: string
                    subheading?: string | null
                    ctaLink: {
                        label: string
                        url: string
                    }
                    /**
                     * Colors of the soft glow behind the content. Several colors blend into a gradient from left to right.
                     */
                    glowColors?: ("pink" | "brand" | "aqua" | "blue" | "magenta" | "lime" | "yellow" | "neutral")[] | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "blogCta"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "imageCenter" | "imageLeft" | "imageRight"
                    sectionDescription?: string | null
                    blog: number | Blog
                    showBorder?: boolean | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "blogPreview"
                }
              | {
                    /**
                     * Spacing above the border in pixels.
                     */
                    paddingTop?: number | null
                    /**
                     * Spacing below the border in pixels.
                     */
                    paddingBottom?: number | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "border"
                }
              | {
                    badge?: string | null
                    badge_link?: string | null
                    /**
                     * Use {} as a placeholder for the action title.
                     */
                    heading?: string | null
                    grainientColors?: {
                        /**
                         * Used when the action module does not define brandColor1.
                         */
                        color1?: string | null
                        /**
                         * Used when the action module does not define brandColor2.
                         */
                        color2?: string | null
                        color3?: string | null
                        backgroundColor?: string | null
                    }
                    texts?:
                        | {
                              text: string
                              id?: string | null
                          }[]
                        | null
                    buttons?:
                        | {
                              label: string
                              url: string
                              variant?: ("none" | "normal" | "outlined" | "filled") | null
                              id?: string | null
                          }[]
                        | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "actionHero"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    parametersLabel: string
                    showAllLabel: string
                    showLessLabel: string
                    id?: string | null
                    blockName?: string | null
                    blockType: "actionFunctions"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    settingsLabel: string
                    showAllLabel: string
                    showLessLabel: string
                    id?: string | null
                    blockName?: string | null
                    blockType: "actionEvents"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    id?: string | null
                    blockName?: string | null
                    blockType: "actionReferences"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    searchPlaceholder: string
                    sortNewestLabel: string
                    sortOldestLabel: string
                    loadMoreLabel: string
                    noActionsFoundLabel: string
                    allCategoriesLabel: string
                    categoryLabels: {
                        ai: string
                        analytics: string
                        communication: string
                        cybersecurity: string
                        dataStorage: string
                        developerTools: string
                        development: string
                        financeAccounting: string
                        hitl: string
                        marketing: string
                        miscellaneous: string
                        productivity: string
                        sales: string
                        utility: string
                    }
                    id?: string | null
                    blockName?: string | null
                    blockType: "actionList"
                }
              | {
                    content: {
                        root: {
                            type: string
                            children: {
                                type: any
                                version: number
                                [k: string]: unknown
                            }[]
                            direction: ("ltr" | "rtl") | null
                            format: "left" | "start" | "center" | "right" | "end" | "justify" | ""
                            indent: number
                            version: number
                        }
                        [k: string]: unknown
                    }
                    id?: string | null
                    blockName?: string | null
                    blockType: "markdown"
                }
              | {
                    heading: string
                    description: string
                    nameLabel: string
                    namePlaceholder: string
                    emailLabel: string
                    emailPlaceholder: string
                    messageLabel: string
                    messagePlaceholder: string
                    submitLabel: string
                    id?: string | null
                    blockName?: string | null
                    blockType: "contact"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    cards?:
                        | {
                              title: string
                              description?: string | null
                              link?: {
                                  label?: string | null
                                  url?: string | null
                              }
                              mediaType: "image" | "playground"
                              image?: (number | null) | Media
                              playgroundUrl?: string | null
                              id?: string | null
                          }[]
                        | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "cardRow"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    items: {
                        time: string
                        title: string
                        description: string
                        id?: string | null
                    }[]
                    id?: string | null
                    blockName?: string | null
                    blockType: "roadmap"
                }
              | {
                    sectionHeading?: string | null
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    items: {
                        title: string
                        description?: string | null
                        showImageBorder?: boolean | null
                        bulletPoints?: string[] | null
                        mediaType: "image" | "playground"
                        image?: (number | null) | Media
                        playgroundUrl?: string | null
                        imageFit?: ("cover" | "contain") | null
                        link?: {
                            label?: string | null
                            url?: string | null
                        }
                        id?: string | null
                    }[]
                    id?: string | null
                    blockName?: string | null
                    blockType: "scrollCards"
                }
              | {
                    title: string
                    description?: string | null
                    showImageBorder?: boolean | null
                    bulletPoints?: string[] | null
                    mediaType: "image" | "playground"
                    image?: (number | null) | Media
                    playgroundUrl?: string | null
                    imageFit?: ("cover" | "contain") | null
                    link?: {
                        label?: string | null
                        url?: string | null
                    }
                    id?: string | null
                    blockName?: string | null
                    blockType: "standaloneCard"
                }
              | {
                    sectionHeading?: string | null
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    sourceType: "url" | "media"
                    videoUrl?: string | null
                    video?: (number | null) | Media
                    poster?: (number | null) | Media
                    controls?: boolean | null
                    autoPlay?: boolean | null
                    muted?: boolean | null
                    loop?: boolean | null
                    playsInline?: boolean | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "video"
                }
              | {
                    badge?: string | null
                    badge_link?: string | null
                    heading: string
                    image?: (number | null) | Media
                    showImageBorder?: boolean | null
                    mask?: ("top" | "right" | "bottom" | "left")[] | null
                    /**
                     * Grainient colors of the image frame. Defaults to #6ee7a0, #3b5bdb and #5b3fd6 when left empty.
                     */
                    colors?: {
                        color1?: string | null
                        color2?: string | null
                        color3?: string | null
                    }
                    texts?:
                        | {
                              text: string
                              id?: string | null
                          }[]
                        | null
                    buttons?:
                        | {
                              label: string
                              url: string
                              variant?: ("none" | "normal" | "outlined" | "filled") | null
                              id?: string | null
                          }[]
                        | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "widehero"
                }
              | {
                    sectionHeading?: string | null
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    features?:
                        | {
                              icon: string
                              title: string
                              description?: string | null
                              id?: string | null
                          }[]
                        | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "listFeature"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    items: {
                        number: number
                        description: string
                        enableNumberFlow?: boolean | null
                        suffix?: string | null
                        id?: string | null
                    }[]
                    id?: string | null
                    blockName?: string | null
                    blockType: "stats"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    contentHeading?: string | null
                    contentDescription?: string | null
                    flowLayout: "left" | "right"
                    playgroundUrl?: string | null
                    showBorder?: boolean | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "flowExample"
                }
              | {
                    /**
                     * Used only when the URL does not specify the corresponding option.
                     */
                    selectionDefaults?: {
                        customerType?: ("b2c" | "b2b") | null
                        plan?: ("pro" | "max" | "custom") | null
                        deployment?: ("self_hosted" | "cloud") | null
                        paymentPeriodB2C?: ("monthly" | "quarterly" | "yearly") | null
                        paymentPeriodB2B?: ("monthly" | "quarterly" | "yearly") | null
                        usageB2C?: {
                            workflowExecutions?: number | null
                            aiTokens?: number | null
                        }
                        usageB2B?: {
                            workflowExecutions?: number | null
                            aiTokens?: number | null
                        }
                    }
                    pageIntro?: {
                        heading?: string | null
                        description?: string | null
                    }
                    id?: string | null
                    blockName?: string | null
                    blockType: "subscriptionConfigurator"
                }
              | {
                    pricingCustomerType: "b2c" | "b2b"
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    comparisonHeading?: string | null
                    comparisonIntro?: string | null
                    popularLabel?: string | null
                    customPricePrefix?: string | null
                    customPriceFrom?: number | null
                    discountPrefix?: string | null
                    includedAriaLabel?: string | null
                    emptyValue?: string | null
                    comparisonCategories?:
                        | {
                              title: string
                              rows?:
                                  | {
                                        label: string
                                        pro?: string | null
                                        max?: string | null
                                        custom?: string | null
                                        id?: string | null
                                    }[]
                                  | null
                              id?: string | null
                          }[]
                        | null
                    pro?: {
                        button?: {
                            label?: string | null
                            url?: string | null
                            variant?: ("none" | "normal" | "outlined" | "filled" | "brand") | null
                        }
                    }
                    max?: {
                        button?: {
                            label?: string | null
                            url?: string | null
                            variant?: ("none" | "normal" | "outlined" | "filled" | "brand") | null
                        }
                    }
                    custom?: {
                        button?: {
                            label?: string | null
                            url?: string | null
                            variant?: ("none" | "normal" | "outlined" | "filled" | "brand") | null
                        }
                    }
                    id?: string | null
                    blockName?: string | null
                    blockType: "pricing"
                }
              | {
                    pricingCustomerType: "b2c" | "b2b"
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    copy?: {
                        popularLabel?: string | null
                        customPricePrefix?: string | null
                        customPriceFrom?: number | null
                        discountPrefix?: string | null
                        workflowUnitLabel?: string | null
                        aiTokensUnitLabel?: string | null
                        usageSeparator?: string | null
                        customUsageText?: string | null
                        notSureTitle?: string | null
                        notSureDescription?: string | null
                        detailsButtonLabel?: string | null
                        detailsUrl?: string | null
                        periodSavingsText?: string | null
                    }
                    pricingPeriod: "monthly" | "quarterly" | "yearly"
                    gradient?: ("blue" | "yellow" | "pink" | "aqua" | "brand" | "lime" | "magenta" | "neutral") | null
                    gradientDirection?: ("topLeft" | "topRight" | "bottomLeft" | "bottomRight") | null
                    pro?: {
                        button?: {
                            label?: string | null
                            url?: string | null
                            variant?: ("none" | "normal" | "outlined" | "filled") | null
                        }
                    }
                    max?: {
                        button?: {
                            label?: string | null
                            url?: string | null
                            variant?: ("none" | "normal" | "outlined" | "filled") | null
                        }
                    }
                    custom?: {
                        button?: {
                            label?: string | null
                            url?: string | null
                            variant?: ("none" | "normal" | "outlined" | "filled") | null
                        }
                    }
                    id?: string | null
                    blockName?: string | null
                    blockType: "smallPricing"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "center" | "left"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    featureColumnLabel?: string | null
                    partialLabel?: string | null
                    detailedComparisonsLabel?: string | null
                    footnote?: string | null
                    apps: {
                        logo?: (number | null) | Media
                        logoFallback?: string | null
                        name: string
                        comparisonUrl?: string | null
                        comparisonLinkLabel?: string | null
                        highlighted?: boolean | null
                        features?:
                            | {
                                  category: string
                                  title: string
                                  status: "included" | "partial" | "unavailable"
                                  id?: string | null
                              }[]
                            | null
                        id?: string | null
                    }[]
                    showIcon?: boolean | null
                    buttons?:
                        | {
                              label: string
                              url: string
                              variant?: ("none" | "normal" | "outlined" | "filled") | null
                              id?: string | null
                          }[]
                        | null
                    id?: string | null
                    blockName?: string | null
                    blockType: "compareApplication"
                }
              | {
                    sectionHeading?: string | null
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    items: {
                        /**
                         * Max. 50 characters (shown on up to 2 lines).
                         */
                        title: string
                        /**
                         * Max. 110 characters (shown on up to 3 lines, only for the selected use case).
                         */
                        description?: string | null
                        mediaType: "image" | "playground"
                        image?: (number | null) | Media
                        playgroundUrl?: string | null
                        link?: {
                            label?: string | null
                            url?: string | null
                        }
                        id?: string | null
                    }[]
                    id?: string | null
                    blockName?: string | null
                    blockType: "useCase"
                }
              | {
                    sectionHeading?: string | null
                    sectionLayout: "actionsRight" | "actionsLeft"
                    sectionDescription?: string | null
                    sectionLinkButton?: {
                        label?: string | null
                        url?: string | null
                    }
                    display: "wall" | "tilted" | "spotlight"
                    /**
                     * Shown in this order. Leave empty to show the newest actions.
                     */
                    actions?: (number | Action)[] | null
                    /**
                     * Upper limit of actions shown in the preview.
                     */
                    maxActions: number
                    viewActionLabel: string
                    allActionsLabel: string
                    id?: string | null
                    blockName?: string | null
                    blockType: "actionPreview"
                }
          )[]
        | null
    meta?: {
        title?: string | null
        description?: string | null
        /**
         * Maximum upload file size: 12MB. Recommended file size for images is <500KB.
         */
        image?: (number | null) | Media
    }
    updatedAt: string
    createdAt: string
}

export interface Blog {
    id: number
    title: string
    slug: string
    isPinned?: boolean | null
    category?: (number | null) | BlogCategory
    author: number | TeamMember
    content: {
        root: {
            type: string
            children: {
                type: any
                version: number
                [k: string]: unknown
            }[]
            direction: ("ltr" | "rtl") | null
            format: "left" | "start" | "center" | "right" | "end" | "justify" | ""
            indent: number
            version: number
        }
        [k: string]: unknown
    }
    /**
     * Calculated from the content on save.
     */
    readingTimeMinutes?: number | null
    shortDescription?: string | null
    heroImage?: (number | null) | Media
    heroMediaType?: ("image" | "playground") | null
    heroPlaygroundUrl?: string | null
    meta?: {
        title?: string | null
        description?: string | null
        /**
         * Maximum upload file size: 12MB. Recommended file size for images is <500KB.
         */
        image?: (number | null) | Media
    }
    updatedAt: string
    createdAt: string
}

export interface BlogCategory {
    id: number
    title: string
    slug: string
    /**
     * Optional manual sort order. Lower values appear first.
     */
    order?: number | null
    updatedAt: string
    createdAt: string
}

export interface TeamMember {
    id: number
    name: string
    image?: (number | null) | Media
    shortDescription?: string | null
    about?: string | null
    role?: string | null
    joinedAt?: string | null
    updatedAt: string
    createdAt: string
}

export interface Action {
    id: number
    identifier: string
    module: number | Media
    tags?:
        | (
              | "AI"
              | "Analytics"
              | "Communication"
              | "Cybersecurity"
              | "Data & Storage"
              | "Developer Tools"
              | "Development"
              | "Finance & Accounting"
              | "HITL"
              | "Marketing"
              | "Miscellaneous"
              | "Productivity"
              | "Sales"
              | "Utility"
          )[]
        | null
    references?: (number | Action)[] | null
    slug: string
    title: string
    description?: string | null
    author?: string | null
    version?: string | null
    icon?: string | null
    brandColor1?: string | null
    brandColor2?: string | null
    functions?:
        | {
              [k: string]: unknown
          }
        | unknown[]
        | string
        | number
        | boolean
        | null
    events?:
        | {
              [k: string]: unknown
          }
        | unknown[]
        | string
        | number
        | boolean
        | null
    searchText: string
    updatedAt: string
    createdAt: string
}

export interface Job {
    id: number
    title: string
    slug: string
    category: "engineering" | "marketing" | "design" | "product" | "sales" | "operations"
    type: "full-time" | "part-time" | "contract" | "internship" | "working-student" | "freelance"
    location: "remote" | "hybrid" | "leipzig" | "solingen"
    description: string
    content: {
        root: {
            type: string
            children: {
                type: any
                version: number
                [k: string]: unknown
            }[]
            direction: ("ltr" | "rtl") | null
            format: "left" | "start" | "center" | "right" | "end" | "justify" | ""
            indent: number
            version: number
        }
        [k: string]: unknown
    }
    /**
     * Optional manual sort order. Lower values appear first.
     */
    order?: number | null
    updatedAt: string
    createdAt: string
}

export interface Navigation {
    id: number
    /**
     * Optionales Navigationslogo. Wenn leer, wird das hardcoded Code0 Logo verwendet.
     */
    logo?: (number | null) | Media
    items: {
        items: {
            title: string
            /**
             * Leer lassen, wenn ein Submenu angezeigt werden soll.
             */
            href?: string | null
            order: number
            subMenuGroups?:
                | {
                      title: string
                      items: {
                          key: string
                          title: string
                          href: string
                          description: string
                          icon: string
                          id?: string | null
                      }[]
                      id?: string | null
                  }[]
                | null
            shortLinkGroups?:
                | {
                      title: string
                      links: {
                          title: string
                          href: string
                          newTab?: boolean | null
                          id?: string | null
                      }[]
                      id?: string | null
                  }[]
                | null
            id?: string | null
        }[]
    }
    buttons: {
        buttons: {
            title: string
            href: string
            order: number
            icon: string
            newTab?: boolean | null
            variant: "none" | "normal" | "outlined" | "filled"
            id?: string | null
        }[]
    }
    updatedAt?: string | null
    createdAt?: string | null
}

export interface Footer {
    id: number
    company_name: string
    description?: string | null
    image?: (number | null) | Media
    contactEmail?: string | null
    legalLinks: {
        privacy: {
            label: string
            url: string
        }
        legalNotice: {
            label: string
            url: string
        }
        terms: {
            label: string
            url: string
        }
    }
    socialLinks?:
        | {
              platform: "instagram" | "discord" | "x" | "linkedin" | "github"
              url: string
              id?: string | null
          }[]
        | null
    groups: {
        heading: string
        items: {
            label: string
            url: string
            id?: string | null
        }[]
        id?: string | null
    }[]
    updatedAt?: string | null
    createdAt?: string | null
}

export interface CookieBanner {
    id: number
    common?: {
        acceptAll?: string | null
        rejectAll?: string | null
        customize?: string | null
        save?: string | null
    }
    cookieBanner?: {
        title?: string | null
        description?: string | null
    }
    consentManagerDialog?: {
        title?: string | null
        description?: string | null
    }
    consentTypes?: {
        necessary?: {
            title?: string | null
            description?: string | null
        }
        measurement?: {
            title?: string | null
            description?: string | null
        }
        marketing?: {
            title?: string | null
            description?: string | null
        }
    }
    legalLinks?: {
        privacyPolicy?: {
            label?: string | null
            href?: string | null
        }
        termsOfService?: {
            label?: string | null
            href?: string | null
        }
    }
    updatedAt?: string | null
    createdAt?: string | null
}

export interface SubscriptionConfig {
    id: number
    defaults: {
        deployment: "self_hosted" | "cloud"
        customerType: "b2b" | "b2c"
        paymentPeriod: {
            b2b: "monthly" | "quarterly" | "yearly"
            b2c: "monthly" | "quarterly" | "yearly"
        }
    }
    subscribe: {
        label: string
        baseUrl: string
    }
    contactSales: {
        prompt: string
        label: string
        href: string
    }
    deployment: {
        label: string
        description?: string | null
        /**
         * Highlight color of the selected option in this step.
         */
        color: "brand" | "pink" | "yellow" | "aqua" | "blue" | "lime" | "magenta"
        selfHosted: {
            title: string
            description: string
            image?: (number | null) | Media
        }
        cloud: {
            title: string
            description: string
            image?: (number | null) | Media
        }
    }
    customerType: {
        label: string
        description?: string | null
        /**
         * Highlight color of the selected option in this step.
         */
        color: "brand" | "pink" | "yellow" | "aqua" | "blue" | "lime" | "magenta"
        b2b: {
            title: string
            description: string
            image?: (number | null) | Media
        }
        b2c: {
            title: string
            description: string
            image?: (number | null) | Media
        }
    }
    paymentPeriod: {
        label: string
        description?: string | null
        monthlyText: string
        /**
         * Text before what the whole payment period saves compared to paying monthly, for example Save €30.
         */
        savingsLabel: string
        quarterlyText: string
        yearlyText: string
        monthlyPeriodSuffix: string
        quarterlyPeriodSuffix: string
        yearlyPeriodSuffix: string
        /**
         * Highlight color of the selected option in this step.
         */
        color: "brand" | "pink" | "yellow" | "aqua" | "blue" | "lime" | "magenta"
        monthlyImage?: (number | null) | Media
        quarterlyImage?: (number | null) | Media
        yearlyImage?: (number | null) | Media
    }
    plan: {
        title: string
        description?: string | null
        /**
         * Highlight color of the selected option in this step.
         */
        color: "brand" | "pink" | "yellow" | "aqua" | "blue" | "lime" | "magenta"
        /**
         * Name of the AI token quantity in the plan options.
         */
        aiTokensLabel: string
        /**
         * Name of the workflow execution quantity in the plan options.
         */
        workflowExecutionsLabel: string
        /**
         * Shown below how many times the workflow executions of Pro a plan includes, for example 12.5× more workflows.
         */
        moreWorkflowsLabel: string
        pro: {
            title: string
            description: string
            features: {
                text: string
                id?: string | null
            }[]
            image?: (number | null) | Media
        }
        max: {
            title: string
            description: string
            features: {
                text: string
                id?: string | null
            }[]
            /**
             * Compares a quantity of the selected Max plan with Pro. Use {multiplier} to insert how many times the Pro quantity it is, for example 8×.
             */
            comparisonText: string
            /**
             * Shown below the price of the selected Max plan. Use {amount} to insert what Max costs more than Pro in the same payment period.
             */
            priceDifferenceText: string
            image?: (number | null) | Media
        }
        custom: {
            title: string
            description: string
            features: {
                text: string
                id?: string | null
            }[]
            /**
             * Shown while Custom is not selected. Use {quantities} to insert the smallest AI token and workflow execution packages.
             */
            quantitiesText: string
            /**
             * Shown instead of a price while Custom is not selected.
             */
            priceFallbackText: string
            image?: (number | null) | Media
        }
    }
    workflowExecutions: {
        title: string
        suffix: string
    }
    aiTokens: {
        title: string
        suffix: string
    }
    updatedAt?: string | null
    createdAt?: string | null
}

export interface Checkout {
    id: number
    login: {
        heading: string
        description: string
        loginLabel: string
        guestHeading: string
        guestDescription: string
        guestLabel: string
        invalidEmailMessage: string
        guestCreationErrorMessage: string
        rateLimitErrorMessage: string
    }
    summary: {
        eyebrow: string
        /**
         * {plan} is replaced with the selected plan title.
         */
        heading: string
        description: string
        /**
         * Shown below the order summary. {date} is replaced with the end of the first billing period.
         */
        nextChargeText: string
        pricing: {
            baseLabel: string
            workflowExecutionsLabel: string
            discountInputPlaceholder: string
            discountButtonLabel: string
            discountPromptLabel: string
            /**
             * Shown below the title of the discount code dialog.
             */
            discountDialogDescription: string
            discountRemoveLabel: string
            taxLabel: string
            taxInclusiveLabel: string
            taxExclusiveLabel: string
            subtotalLabel: string
            totalExcludingTaxLabel: string
            /**
             * Shown after the tax name, for example VAT – Germany (19% on €65.67). {rate} and {amount} are replaced.
             */
            taxRateLabel: string
            totalDueTodayLabel: string
            /**
             * Shown next to the total when tax applies.
             */
            totalIncludingTaxSuffix: string
            totalLabel: string
            perMonthSuffix: string
        }
    }
    form: {
        /**
         * Version identifier stored with each checkout consent. Update this whenever the terms change; this value is shared across locales.
         */
        termsVersion: string
        /**
         * Shown with a lock icon in the checkout header.
         */
        secureCheckoutLabel: string
        /**
         * Heading above the customer selection and email.
         */
        contactHeading: string
        /**
         * Heading above the billing address.
         */
        billingHeading: string
        /**
         * Tooltip shown when the payment period selector is disabled in the payment step.
         */
        paymentPeriodLockedTooltip: string
        continueLabel: string
        /**
         * Shown below the continue to payment button.
         */
        notChargedYetText: string
        backToBillingLabel: string
        /**
         * Accessible label of the button that closes the checkout form sheet on phones.
         */
        closeLabel: string
        /**
         * Button in the selected billing address card at the top of the payment step.
         */
        billingChangeLabel: string
        payNowLabel: string
        /**
         * Shown with a lock icon below the pay button.
         */
        securePaymentText: string
        /**
         * Legal consent checkbox in the payment step, shown for personal (B2C) customers only. Required before paying; never pre-checked.
         */
        withdrawalConsentText: string
        /**
         * Error shown below each required consent checkbox in the payment step that is not ticked when paying.
         */
        consentRequiredMessage: string
        sendOfferPrompt: string
        /**
         * Shown below the primary billing button for business customers only.
         */
        sendOfferLabel: string
        sendOfferTitle: string
        sendOfferDescription: string
        /**
         * Use {email} to insert the recipient address.
         */
        sendOfferSuccess: string
        sendOfferBillingRequired: string
        processingLabel: string
        customerSelectLabel: string
        newCustomerLabel: string
        nameLabel: string
        emailLabel: string
        emailPlaceholder: string
        phoneLabel: string
        line1Label: string
        line2Label: string
        cityLabel: string
        stateLabel: string
        postalCodeLabel: string
        countryLabel: string
    }
    /**
     * Checklist of what happens after paying, always shown below the order summary. Each step shows its title in bold followed by the description.
     */
    nextSteps: {
        heading: string
        step1Title: string
        step1Description: string
        step2Title: string
        step2Description: string
        step3Title: string
        step3Description: string
    }
    success: {
        heading: string
        description: string
        licenseDashboardLabel: string
        sculptorLabel: string
        licenseDownloadLabel: string
        licenseDownloadError: string
        licensePendingLabel: string
        licenseStatusRetryLabel: string
        delayedHeading: string
        /**
         * Shown when polling pauses after payment has been confirmed, while the license is still being prepared.
         */
        delayedConfirmedDescription: string
        /**
         * Shown when polling pauses before payment has been confirmed.
         */
        delayedPendingDescription: string
        /**
         * Shown once the payment is confirmed. The exact amount is on the Stripe receipt, not on this page.
         */
        receiptHint: string
        /**
         * Receipt detail shown once the license is ready.
         */
        invoiceNumberLabel: string
        /**
         * Receipt detail shown once the license is ready.
         */
        purchaseDateLabel: string
        /**
         * Receipt detail shown once the license is ready.
         */
        paymentMethodLabel: string
        /**
         * Receipt detail shown once the license is ready.
         */
        receiptEmailLabel: string
        /**
         * Receipt detail shown once the license is ready.
         */
        nextBillingDateLabel: string
        /**
         * Lead-in of the support line shown below the actions once the payment is confirmed.
         */
        supportText: string
        /**
         * Support address linked in the support line.
         */
        supportEmail: string
        /**
         * Shown after payment confirmation for guest checkouts only.
         */
        guestAccountHint: string
        failedHeading: string
        failedDescription: string
        invalidHeading: string
        invalidDescription: string
        checkoutRetryLabel: string
    }
    updatedAt?: string | null
    createdAt?: string | null
}

export interface License {
    id: number
    licenses: string
    license: string
    licenseDescription: string
    emptyLicenses: string
    sidebar: {
        logout: string
        loggingOut: string
        backToCustomerLabel: string
        backToCustomersLabel: string
        downloadLicenseLabel: string
        homeLabel: string
        userMenuLabel: string
        profileLabel: string
        settingsLabel: string
        workspacesLabel: string
    }
    dashboard: {
        customersLabel: string
        customersDescription: string
        emptyCustomers: string
        recentLicensesLabel: string
        recentLicensesDescription: string
        activeLicensesLabel: string
        typeLabel: string
        customerLabel: string
        nameLabel: string
        emailLabel: string
        lastEditedLabel: string
        statusLabel: string
        paymentPeriodLabel: string
        workflowExecutionsLabel: string
        aiTokensLabel: string
        editionLabel: string
        nextBillingDateLabel: string
        usageLabel: string
        usageDescription: string
        usageOfLabel: string
        usageRemainingLabel: string
        usageUnlimitedLabel: string
        usageExceededLabel: string
        usageResetsAtLabel: string
        usageUpdatedAtLabel: string
        usageUnavailableDescription: string
    }
    values: {
        customerTypes: {
            personal: string
            business: string
        }
        deploymentTypes: {
            cloud: string
            selfHosted: string
        }
        paymentPeriods: {
            monthly: string
            quarterly: string
            yearly: string
        }
        statuses: {
            active: string
            pending: string
            incomplete: string
            paused: string
            trialing: string
            unpaid: string
            pastDue: string
            canceled: string
            incompleteExpired: string
        }
        invoiceStatuses: {
            paid: string
            draft: string
            open: string
            uncollectible: string
            void: string
        }
        plans: {
            pro: string
            max: string
            custom: string
        }
        editions: {
            cloud: string
            selfHosted: string
        }
        unknown: string
    }
    invoices: {
        title: string
        description: string
        empty: string
        numberLabel: string
        numberPendingLabel: string
        billingDateLabel: string
        amountLabel: string
        statusLabel: string
        downloadLabel: string
        viewLabel: string
        unavailableLabel: string
        payLabel: string
        pendingPaymentDescription: string
    }
    pagination: {
        loadMoreLabel: string
        loadingLabel: string
        previousPageLabel: string
        nextPageLabel: string
    }
    updatedAt?: string | null
    createdAt?: string | null
}

export interface LicenseDialog {
    id: number
    editor: {
        customerTitle: string
        customerDescription: string
        contactHeading: string
        /**
         * Descriptions shown below the inputs of the customer edit dialog.
         */
        fieldDescriptions: {
            name: string
            email: string
            phone: string
            line1: string
            line2: string
            postalCode: string
            city: string
            state: string
            country: string
        }
        deleteCustomerLabel: string
        deleteCustomerDescription: string
        deleteCustomerConfirmLabel: string
        paymentMethodDescription: string
        loadingPaymentMethodLabel: string
        savePaymentMethodLabel: string
        savingPaymentMethodLabel: string
        paymentMethodSuccess: string
        noPaymentMethodsLabel: string
        addPaymentMethodLabel: string
        removePaymentMethodLabel: string
        removingPaymentMethodLabel: string
        settingPaymentMethodLabel: string
        licenseTitle: string
        licenseEditDescription: string
        licenseDescription: string
        noNamespaceLabel: string
        changeNamespaceLabel: string
        cancellationHeading: string
        saveLabel: string
        closeLabel: string
        generalTabLabel: string
        paymentMethodsTabLabel: string
        paymentMethodTabLabel: string
    }
    billing: {
        heading: string
        description: string
        statusDescription: string
        periodLabel: string
        currentPeriodEndLabel: string
        /**
         * Use {date} as a placeholder for the end of the current period.
         */
        currentPeriodEndDescription: string
        /**
         * Replaces the renewal text while a change is scheduled. Use {selection} for the new plan and {date} for the day it applies.
         */
        currentPeriodEndPendingDescription: string
        /**
         * Replaces the renewal text once the subscription is canceled. Use {date} for the day access ends.
         */
        currentPeriodEndCanceledDescription: string
        /**
         * Shown below the next billing date on the license page. Use {selection} as a placeholder for the scheduled change.
         */
        pendingChangeNote: string
        currentPeriodEndUnknownDescription: string
        changePeriodLabel: string
    }
    upgrade: {
        title: string
        description: string
        planHeading: string
        previewHeading: string
        submitLabel: string
        /**
         * Legal consent checkbox above the upgrade button, shown for personal (B2C) licenses only. Required before upgrading; never pre-checked.
         */
        withdrawalConsentText: string
    }
    subscriptionPreview: {
        totalLabel: string
        totalDescription: string
        prorationLabel: string
        prorationDescription: string
        immediateNote: string
        scheduledNote: string
        loadingLabel: string
    }
    cancel: {
        description: string
        confirmLabel: string
        immediateConfirmLabel: string
        immediateDescription: string
        immediateUntilLabel: string
        immediateConfirmDescription: string
        immediateConfirmSubmitLabel: string
        immediateConfirmBackLabel: string
        pendingHeading: string
        pendingDescription: string
        resumeLabel: string
        extraordinaryLabel: string
        extraordinaryDescription: string
        extraordinaryReasonPlaceholder: string
        extraordinarySubmitLabel: string
        extraordinaryRequestedDescription: string
        extraordinaryReasons: {
            ProlongedOutage: string
            UnresolvedMaterialDefect: string
            CoreFeatureRemoved: string
            DataBreachByProvider: string
            BreachOfContractualCommitment: string
            DpaViolation: string
            UnjustifiedSuspension: string
            Other: string
        }
    }
    updatedAt?: string | null
    createdAt?: string | null
}

export interface LicenseToast {
    id: number
    /**
     * Title of every error toast; the specific error message from the Errors global is shown below it.
     */
    errorTitle: string
    customerSaved: {
        title: string
        description: string
    }
    customerDeleted: {
        title: string
        description: string
    }
    planUpdated: {
        title: string
        description: string
    }
    changeScheduled: {
        title: string
        description: string
    }
    periodUpdated: {
        title: string
        description: string
    }
    canceled: {
        title: string
        description: string
    }
    cancellationScheduled: {
        title: string
        description: string
    }
    resumed: {
        title: string
        description: string
    }
    terminationRequested: {
        title: string
        description: string
    }
    paymentAssigned: {
        title: string
        description: string
    }
    paymentRemoved: {
        title: string
        description: string
    }
    paymentConfirmed: {
        title: string
        description: string
    }
    invoicePaid: {
        title: string
        description: string
    }
    paymentProcessing: {
        title: string
        description: string
    }
    namespaceLinked: {
        title: string
        description: string
    }
    updatedAt?: string | null
    createdAt?: string | null
}

export interface Error {
    id: number
    dashboardLoad: string
    retry: string
    customerUpdate: string
    customerDelete: string
    paymentMethodLoad: string
    paymentMethodUpdate: string
    paymentMethodRemove: string
    paymentMethodInUse: string
    paymentMethodAssign: string
    namespaceInUse: string
    licenseUpdate: string
    subscriptionPreview: string
    billingUpdate: string
    subscriptionCancel: string
    subscriptionResume: string
    extraordinaryTermination: string
    planUpgrade: string
    upgradePaymentPending: string
    paymentFallback: string
    sessionUnavailable: string
    customerCreation: string
    customerTypeMismatch: string
    checkoutCustomerTypeLogin: string
    checkoutCustomer: string
    checkoutSession: string
    checkoutRateLimit: string
    checkoutSessionExpired: string
    billingAddressUpdate: string
    emailUpdate: string
    paymentConfirmation: string
    checkoutConsentMissing: string
    checkoutConsentRecord: string
    checkoutConsentSession: string
    checkoutRestart: string
    discountSessionRequired: string
    discountValidation: string
    offerSend: string
    offerDelivery: string
    checkoutLicenseStatus: string
    updatedAt?: string | null
    createdAt?: string | null
}
