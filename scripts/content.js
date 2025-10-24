function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: #333;
        color: white;
        padding: 12px 24px;
        border-radius: 4px;
        z-index: 9999;
        opacity: 0;
        transition: opacity 0.3s ease-in-out;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.opacity = '1';
    }, 100);

    setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 2000);
}

function getHeaders() {
    // Check if auto-clipboard is enabled
    chrome.storage.sync.get(['autoClipboardEnabled'], function(result) {
        if (result.autoClipboardEnabled !== false) { // Default to true if not set
            var token = localStorage.getItem('CognitoIdentityServiceProvider.accessToken');
            if (token) {
                navigator.clipboard.writeText(token).then(() => {
                    showNotification("Token copied to clipboard!");
                }, () => {
                    showNotification("Failed to copy token");
                });
            }
        }
    });
}

function autoClickCancel() {
    const firstButtonSelector = '#swagger-ui > section > div.swagger-ui > div:nth-child(2) > div.scheme-container > section > div.auth-wrapper > div > div.modal-ux > div > div > div.modal-ux-content > div > form > div.auth-btn-wrapper > button.btn.modal-btn.auth.authorize.button';
    const secondButtonSelector = '#swagger-ui > section > div.swagger-ui > div:nth-child(2) > div.scheme-container > section > div.auth-wrapper > div > div.modal-ux > div > div > div.modal-ux-content > div > form > div.auth-btn-wrapper > button.btn.modal-btn.auth.btn-done.button';

    const firstButton = document.querySelector(firstButtonSelector);
    if (firstButton) {
        firstButton.addEventListener('click', () => {
            setTimeout(() => {
                const secondButton = document.querySelector(secondButtonSelector);
                if (secondButton) {
                    secondButton.click();
                    showNotification("Second button clicked automatically!");
                }
            }, 500);
        });
    }
}

function setupExpandingButtonPairs() {
    const baseExpandButton = '/html/body/div[1]/section/div[2]/div[2]/div[4]/section/div/span[1]/div/div/div/span[INDEX]/div/div/button[1]';
    const baseCorrespondingButton = '/html/body/div[1]/section/div[2]/div[2]/div[4]/section/div/span[1]/div/div/div/span[INDEX]/div/div[2]/div/div[1]/div[1]/div[2]/button';

    function getElementByXPath(xpath) {
        return document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    }

    function setupButtonPair(index) {
        const expandButtonXPath = baseExpandButton.replace('[INDEX]', index);
        const correspondingButtonXPath = baseCorrespondingButton.replace('[INDEX]', index);
        const expandButton = getElementByXPath(expandButtonXPath);
        if (expandButton) {
            expandButton.addEventListener('click', () => {
                setTimeout(() => {
                    const correspondingButton = getElementByXPath(correspondingButtonXPath);
                    if (correspondingButton) {
                        correspondingButton.click();
                        showNotification(`Clicked corresponding button for index ${index}!`);
                    }
                }, 500);
            });
        }
    }
    for (let i = 1; i <= 10; i++) {
        setupButtonPair(i);
    }
}

function setupAuthFlow() {
    const selectors = {
        triggerButtons: [
            "#operations-user-preference-routing-controller-getTenureHistoryUserPreferenceForUserId > div > button.authorization__btn.locked",
            "#swagger-ui > section > div.swagger-ui > div:nth-child(2) > div.scheme-container > section > div.auth-wrapper > button"
        ],
        tokenInput: "#swagger-ui > section > div.swagger-ui > div:nth-child(2) > div.scheme-container > section > div.auth-wrapper > div > div.modal-ux > div > div > div.modal-ux-content > div > form > div:nth-child(1) > div:nth-child(3) > section > input[type=text]",
        authorizeButton: "#swagger-ui > section > div.swagger-ui > div:nth-child(2) > div.scheme-container > section > div.auth-wrapper > div > div.modal-ux > div > div > div.modal-ux-content > div > form > div.auth-btn-wrapper > button.btn.modal-btn.auth.authorize.button",
        doneButton: "#swagger-ui > section > div.swagger-ui > div:nth-child(2) > div.scheme-container > section > div.auth-wrapper > div > div.modal-ux > div > div > div.modal-ux-content > div > form > div.auth-btn-wrapper > button.btn.modal-btn.auth.btn-done.button"
    };

    async function handleAuthFlow() {
        const waitForElement = (selector) => {
            return new Promise((resolve) => {
                const element = document.querySelector(selector);
                if (element) {
                    resolve(element);
                    return;
                }
                const observer = new MutationObserver(() => {
                    const element = document.querySelector(selector);
                    if (element) {
                        observer.disconnect();
                        resolve(element);
                    }
                });
                observer.observe(document.body, { childList: true, subtree: true });
            });
        };
        try {
            const tokenInput = await waitForElement(selectors.tokenInput);
            const clipboardText = await navigator.clipboard.readText();
            tokenInput.value = clipboardText;
            tokenInput.dispatchEvent(new Event('input', { bubbles: true }));
            const authorizeButton = await waitForElement(selectors.authorizeButton);
            authorizeButton.click();
            setTimeout(async () => {
                const doneButton = await waitForElement(selectors.doneButton);
                doneButton.click();
                showNotification("Auth flow completed!");
            }, 500);
        } catch (err) {
            showNotification("Error in auth flow!");
        }
    }

    function setupTriggerButtons() {
        const checkInterval = setInterval(() => {
            selectors.triggerButtons.forEach(selector => {
                const button = document.querySelector(selector);
                if (button && !button.hasAuthListener) {
                    button.addEventListener('click', handleAuthFlow);
                    button.hasAuthListener = true;
                }
            });
        }, 1000);
        setTimeout(() => { clearInterval(checkInterval); }, 30000);
    }
    setupTriggerButtons();
}

function autoFillInputFields() {
    const basePattern = "div.no-margin > div > div.opblock-section > div.parameters-container > div > table > tbody > tr:nth-child(1) > td.parameters-col_description > input[type=text]";
    
    const operationContainers = [
        "#operations-groups-routing-controller-exploreGroups",
        "#operations-groups-routing-controller-getJoinRequests",
        "#operations-news-routing-controller-getExternalPersonFollowSuggestionsForUserId"
    ];

    function fillInputField(container) {
        const fullSelector = `${container} > ${basePattern}`;
        const input = document.querySelector(fullSelector);
        if (input && !input.value) {
            input.value = "nonprod_dev";
            input.dispatchEvent(new Event('input', { bubbles: true }));
            showNotification(`Filled input in ${container.split('-').pop()}`);
        }
    }

    operationContainers.forEach(container => fillInputField(container));

    const observer = new MutationObserver(() => {
        operationContainers.forEach(container => fillInputField(container));
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    setTimeout(() => observer.disconnect(), 30000);
}

getHeaders();

function init() {
    autoClickCancel();
    setupAuthFlow();
    autoFillInputFields();
}

init();

let lastUrl = window.location.href;
new MutationObserver(() => {
    if (lastUrl !== window.location.href) {
        lastUrl = window.location.href;
        init();
    }
}).observe(document, { subtree: true, childList: true });