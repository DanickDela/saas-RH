/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { screen,fireEvent, getByLabelText } from "@testing-library/dom"
import NewBillUI from "../views/NewBillUI.js"
import NewBill from "../containers/NewBill.js"
import userEvent from "@testing-library/user-event";
import { localStorageMock } from "../__mocks__/localStorage.js";
import mockStore from "../__mocks__/store.js";
import { ROUTES, ROUTES_PATH } from "../constants/routes.js";
import { bills } from "../fixtures/bills.js";
import router from "../app/Router.js";

jest.mock("../app/store", () => mockStore);

const setNewBill = () => {
    document.body.innerHTML = NewBillUI()
    return new NewBill({
        document,
        onNavigate,
        store: mockStore,
        localStorage: window.localStorage,
    });
};

describe("Given I am connected as an employee", () => {
  describe("When I am on NewBill Page", () => {
        beforeEach(() => {

            Object.defineProperty(window, "localStorage", {
                value: localStorageMock
            })

            window.localStorage.setItem(
                "user",
                JSON.stringify({ 
                type: "Employee",
                email: "test@test.tld" })
            )

            // setup DOM
            const root = document.createElement("div")
            root.setAttribute("id", "root")
            document.body.appendChild(root)

            //initialize router
            router();
            window.onNavigate(ROUTES_PATH.NewBill); 
            
        });

        afterEach(() => {
                jest.resetAllMocks();
                document.body.innerHTML = "";
        })

        // --------------------------------------------------
        // TESTS UI
        // --------------------------------------------------


        test("Then newBill icon in vertical layout should be highlighted", () => {
            const MailIcon = screen.getByTestId("icon-mail");
            // check if the icon is highlighted
            expect(MailIcon.classList.contains("active-icon")).toBe(true)
        })

        test("Then NewBill form should be rendered", () => {

            expect(screen.getByText("Envoyer une note de frais")).toBeTruthy();
            expect(screen.getByTestId("form-new-bill")).toBeTruthy();

        })

        // --------------------------------------------------
        // CONTAINER TESTS
        // --------------------------------------------------

        test("When submitting empty form, Then page should not crash", () => {
            const onNavigate = jest.fn()
            const newBill = setNewBill();

           
            fireEvent.submit(screen.getByTestId("form-new-bill"))

            expect(screen.getByTestId("form-new-bill")).toBeTruthy()
        })
     
        // Champ non rempli 
        describe("When I do not fill fields and I click on submit button", () => {
            test("Then it should stay on newbill page", () => {
                const newBill = setNewBill();

                const NewBillForm = screen.getByTestId("form-new-bill");
                const handleSubmit = jest.spyOn(newBill, "handleSubmit");
                NewBillForm.addEventListener("submit", handleSubmit);

                fireEvent.submit(NewBillForm);

                expect(handleSubmit).toHaveBeenCalledTimes(1);
                // le formulaire de nouvelle note de frais est toujours affiché
                expect(NewBillForm).toBeVisible();
            });
        });

        // Extension du fichier uploadé non correcte
        describe("When I am on NewBill page and I upload a file with an extension other than jpg, jpeg , png", () => {
            test("Then an error message for the file input should be displayed", () => {
                const newBill = setNewBill();

                const handleChangeFile = jest.spyOn(newBill, "handleChangeFile")
                const fileInput = screen.getByTestId("file")
                const ValidationFile = jest.spyOn(newBill, "ValidationFile");
    
                fileInput.addEventListener("change", handleChangeFile);

                fireEvent.change(fileInput, {
                    target: {
                        files: [
                            new File(["test"], "test.pdf", {
                                type: "application/pdf",
                            }),
                        ],
                    },
                });
                expect(handleChangeFile).toHaveBeenCalledTimes(1);
                expect(ValidationFile.mock.results[0].value).toBeFalsy();

                expect(fileInput).toHaveClass("is-invalid")
              
        })

        // Extension du fichier uploadé correcte (jpehg, jpg, png)
        describe("When I am on NewBill page and I upload a file with an extension jpg, jpeg or png", () => {
            test("Then no error message for the file input should be displayed", () => {
                const newBill = setNewBill();

                const handleChangeFile = jest.spyOn(newBill, "handleChangeFile");
                const fileInput = screen.getByTestId("file");
                const ValidationFile = jest.spyOn(newBill, "ValidationFile");

                fileInput.addEventListener("change", handleChangeFile);

                
                fireEvent.change(fileInput, {
                    target: {
                        files: [
                            new File(["test"], "test.jpg", {
                                type: "image/jpg",
                            }),
                        ],
                    },
                });

                expect(handleChangeFile).toHaveBeenCalledTimes(1);
                expect(ValidationFile.mock.results[0].value).toBeTruthy();

                expect(fileInput).not.toHaveClass("is-invalid");
            });
        });


        // POST New Bill
        describe("When I submit button a new bill", () => {
            test("Then the bill is sent to the store and I am redirected to Bills page", async () => {
                const onNavigate = pathname => {
                    console.log("onNavigate to", pathname);
                    document.body.innerHTML = ROUTES({ pathname });
                };

                const newBill = new NewBill({
                    document,
                    onNavigate,
                    store: mockStore,
                    localStorage: window.localStorage,
                });

                const inputData = bills[0];
                // Récupération du formulaire
                const newBillForm = screen.getByTestId("form-new-bill");

                const file = new File(
                    ["dummy image content"],
                    inputData.fileName,
                    { type: "image/jpg" }
                )
  
                await userEvent.upload(
                    screen.getByTestId("file"),
                    file
                );
                
                const ValidationFile = jest.spyOn(newBill, "ValidationFile");

                // remplir les champs
                await userEvent.selectOptions(
                    screen.getByTestId("expense-type"),
                    inputData.type
                )
                
                await userEvent.type(
                    screen.getByTestId("expense-name"),
                    inputData.name
                )
                await userEvent.type(
                    screen.getByTestId("datepicker"),
                    inputData.date
                )
                await userEvent.type(
                    screen.getByTestId("amount"),
                    inputData.amount.toString()
                )

                fireEvent.change(screen.getByTestId("datepicker"), {
                    target: { value: inputData.date },
                });

                await userEvent.type(
                    screen.getByTestId("vat"),
                    inputData.vat
                )
                await userEvent.type(
                    screen.getByTestId("pct"),
                    inputData.pct.toString()
                )
                await userEvent.type(
                    screen.getByTestId("commentary"),
                    inputData.commentary
                )

                await userEvent.upload(screen.getByTestId("file"), file)

                // Vérification des valeurs des champs
                expect(screen.getByTestId("expense-type").validity.valueMissing).toBeFalsy();
                expect(screen.getByTestId("expense-name").validity.valueMissing).toBeFalsy();
                expect(screen.getByTestId("datepicker").validity.valueMissing).toBeFalsy();
                expect(screen.getByTestId("amount").validity.valueMissing).toBeFalsy();
                expect(screen.getByTestId("vat").validity.valueMissing).toBeFalsy();
                expect(ValidationFile(file)).toBeTruthy();  
                newBill.fileName = file.name;

                // simulate form submission
                const submitButton = screen.getByRole("button", { name: /envoyer/i });
                expect(submitButton.type).toBe("submit");

                 // on envoie lformulaire
                const handleSubmit = jest.fn(newBill.handleSubmit);
                newBillForm.addEventListener("submit", handleSubmit);
                userEvent.click(submitButton);
          
                // handleSubmit a bien été appelé
                expect(handleSubmit).toHaveBeenCalled();

                //Sommes nous revunusur la page Bill
                expect(screen.getByText(/Mes notes de frais/i)).toBeVisible();

            });

            test("Then a new bill should be created", async () => {

                jest.spyOn(mockStore.bills(), "create").mockResolvedValue({
                    fileUrl: "https://localhost:3456/images/test.jpg",
                    key: "1234",
                });

                jest.spyOn(mockStore.bills(), "update").mockResolvedValue({
                    status: "pending"
                });

                const { fileUrl, key } = await mockStore.bills().create();
                expect(mockStore.bills().create).toHaveBeenCalledTimes(1);
                expect(key).toBe("1234");
                expect(fileUrl).toBe("https://localhost:3456/images/test.jpg");

                const newBill = mockStore.bills().update();

                expect(mockStore.bills().update).toHaveBeenCalledTimes(1);
                await expect(newBill).resolves.toEqual({ status: "pending" });
            })
        });
    })
})
})