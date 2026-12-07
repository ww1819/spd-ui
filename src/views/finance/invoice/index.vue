<template>
  <div class="app-container list-page finance-invoice-page invoice-detail-host" :class="{ 'is-modal-open': transferDialogVisible || detailDialogVisible }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.invoiceNo"
              placeholder="发票编码"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-model="queryParams.billNo"
              placeholder="单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="queryParams.warehouseId" />
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectSupplier v-model="queryParams.supplierId" />
            </div>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
              <el-radio-group v-model="queryParams.dateQueryType" size="small" class="apply-date-type-group">
                <el-radio-button label="invoice">开票日期</el-radio-button>
                <el-radio-button label="audit">复核日期</el-radio-button>
              </el-radio-group>
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item class="query-item-inline query-item-status">
              <el-select v-model="queryParams.transferStatus" placeholder="移交状态" clearable class="apply-query-field">
                <el-option label="未移交" :value="0" />
                <el-option label="已移交" :value="1" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="primary"
          size="small"
          icon="el-icon-s-promotion"
          class="spd-btn spd-btn--primary"
          :disabled="multiple"
          :loading="transferring"
          @click="handleTransfer"
        >移交</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
      <el-table
        ref="applyMainTable"
        v-loading="loading"
        :data="invoiceList"
        class="table-compact apply-main-table"
        row-key="id"
        :row-class-name="applyMainRowClassName"
        :height="mainTableHeight"
        border
        stripe
        @selection-change="handleSelectionChange"
        @row-dblclick="handleMainRowDblclick"
      >
        <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
        <el-table-column label="序号" width="55" align="center" class-name="apply-index-col" show-overflow-tooltip>
          <template slot-scope="scope">
            {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
          </template>
        </el-table-column>
        <el-table-column label="发票编码" prop="invoiceNo" min-width="120" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.invoiceNo || "--" }}</template>
        </el-table-column>
        <el-table-column label="发票金额" prop="amount" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span v-if="scope.row.amount != null && scope.row.amount !== ''">{{ formatAmount(scope.row.amount) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column label="单号" prop="billNo" min-width="150" align="left" header-align="center" show-overflow-tooltip resizable class-name="apply-col-billno">
          <template slot-scope="scope">{{ scope.row.billNo || "--" }}</template>
        </el-table-column>
        <el-table-column label="仓库" prop="warehouseName" min-width="120" align="left" header-align="center" show-overflow-tooltip resizable class-name="apply-col-warehouse">
          <template slot-scope="scope">{{ scope.row.warehouseName || "--" }}</template>
        </el-table-column>
        <el-table-column label="供应商" prop="supplierName" min-width="160" align="left" header-align="center" show-overflow-tooltip resizable class-name="apply-col-supplier">
          <template slot-scope="scope">{{ scope.row.supplierName || "--" }}</template>
        </el-table-column>
        <el-table-column label="复核人" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.reviewByName || scope.row.auditBy || "--" }}</template>
        </el-table-column>
        <el-table-column label="复核日期" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ formatMaybeDate(scope.row.reviewDate || scope.row.auditTime) }}</template>
        </el-table-column>
        <el-table-column label="经办人" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.handlerName || "--" }}</template>
        </el-table-column>
        <el-table-column label="移交状态" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <el-tag :type="Number(scope.row.transferStatus) === 1 ? 'success' : 'info'">
              {{ Number(scope.row.transferStatus) === 1 ? "已移交" : "未移交" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="移交人" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.transferByName || "--" }}</template>
        </el-table-column>
        <el-table-column label="移交日期" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ formatMaybeDate(scope.row.transferDate) }}</template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="140" align="left" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.remark || "--" }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" header-align="center" width="90" class-name="apply-action-col small-padding fixed-width">
          <template slot-scope="scope">
            <el-button size="mini" type="text" icon="el-icon-view" @click.stop="handleView(scope.row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="apply-pagination-wrap" ref="paginationWrap">
        <pagination :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />
      </div>
    </div>

    <FinanceInvoiceTransferDialog
      :visible.sync="transferDialogVisible"
      :bill-nos="transferBillNos"
      :user-options="userOptions"
      :saving="transferring"
      :value="transferForm"
      @save="submitTransferForm"
    />
    <InvoiceEntryDetailDialog v-if="detailDialogVisible" />
  </div>
</template>

<script>
import { listInvoice } from "@/api/finance/invoice";
import { getInWarehouse, updateWarehouse } from "@/api/warehouse/warehouse";
import { listUserAll } from "@/api/system/user";
import SelectSupplier from "@/components/SelectModel/SelectSupplier";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import { parseTime } from "@/utils/ruoyi";

export default {
  name: "FinanceInvoice",
  components: {
    SelectSupplier,
    SelectWarehouse,
    FinanceInvoiceTransferDialog: () => import("./components/FinanceInvoiceTransferDialog"),
    InvoiceEntryDetailDialog: () => import("@/views/fp/init/components/InvoiceEntryDetailDialog")
  },
  data() {
    return {
      loading: false,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      mainTableHeight: 400,
      selectedRowMap: {},
      total: 0,
      invoiceList: [],
      transferring: false,
      transferDialogVisible: false,
      detailDialogVisible: false,
      transferBillNos: [],
      transferTargetRows: [],
      userOptions: [],
      transferForm: {
        transferUserKey: "",
        transferDate: "",
        transferStatus: 1
      },
      detailForm: {
        id: null,
        billNo: "",
        supplierName: "",
        warehouseName: "",
        createrName: "",
        billDate: "",
        totalAmount: "",
        invoiceNumber: "",
        invoiceAmount: "",
        invoiceTime: "",
        stkIoBillEntryList: []
      },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        invoiceNo: undefined,
        billNo: undefined,
        warehouseId: undefined,
        supplierId: undefined,
        transferStatus: undefined,
        reviewedOnly: 1,
        dateQueryType: "invoice",
        beginDate: undefined,
        endDate: undefined
      },
      selectedRow: null
    };
  },
  mounted() {
    window.addEventListener("resize", this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    this.loadUserOptions();
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList();
      });
    });
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.onApplyWindowResize);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    detailDialogVisible() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    transferDialogVisible() {
      this.$nextTick(() => this.updateMainTableHeight());
    }
  },
  methods: {
    onApplyWindowResize() {
      this.updateMainTableHeight();
    },
    scheduleApplyLayoutRefresh() {
      this.$nextTick(() => {
        this.updateMainTableHeight();
        requestAnimationFrame(() => this.updateMainTableHeight());
      });
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8;
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) table.doLayout();
        this.$nextTick(() => {
          this.syncApplyTableSticky();
          requestAnimationFrame(() => this.syncApplyTableSticky());
        });
      });
    },
    syncApplyTableSticky() {
      const table = this.$refs.applyMainTable;
      const root = table && table.$el;
      if (!root) return;
      const bodyWrap = root.querySelector(".el-table__body-wrapper");
      if (!bodyWrap) return;
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth);
      root.style.setProperty("--apply-v-scrollbar", `${sw}px`);
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : "";
    },
    applyMainRowClassName({ row }) {
      const key = this.getApplyMainRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return "apply-row-selected";
      }
      return "";
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable;
      if (!table || !this.invoiceList || !this.invoiceList.length) return;
      const keys = this.selectedRowMap || {};
      if (!Object.keys(keys).length) return;
      this.invoiceList.forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key && keys[key]) {
          table.toggleRowSelection(row, true);
        }
      });
    },
    formatAmount(val) {
      const n = Number(val);
      if (Number.isNaN(n)) return "--";
      return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    },
    formatMaybeDate(val) {
      if (!val) return "--";
      return parseTime(val, "{y}-{m}-{d}") || "--";
    },
    getList() {
      this.loading = true;
      const params = {
        ...this.queryParams,
        reviewedOnly: 1
      };
      listInvoice(params)
        .then((res) => {
          this.invoiceList = res.rows || [];
          this.total = res.total || 0;
          this.loading = false;
          this.$nextTick(() => {
            this.restoreMainPageSelection();
            this.scheduleApplyLayoutRefresh();
          });
        })
        .catch(() => {
          this.loading = false;
          this.scheduleApplyLayoutRefresh();
        });
    },
    handleSelectionChange(selection) {
      const pageKeys = (this.invoiceList || [])
        .map((row) => this.getApplyMainRowKey(row))
        .filter(Boolean);
      pageKeys.forEach((key) => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key);
        }
      });
      (selection || []).forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key) {
          this.$set(this.selectedRowMap, key, row);
        }
      });
      this.ids = Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key);
        return Number.isNaN(n) ? key : n;
      });
      this.single = this.ids.length !== 1;
      this.multiple = !this.ids.length;
      this.selectedRow = this.ids.length === 1 ? this.selectedRowMap[String(this.ids[0])] : null;
    },
    handleMainRowDblclick(row, column) {
      if (!row || !this.$refs.applyMainTable) return;
      const type = column && column.type;
      const label = column && column.label;
      if (type === "selection" || label === "操作") return;
      this.$refs.applyMainTable.toggleRowSelection(row);
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    handleView(row) {
      if (!row || !row.id) return;
      getInWarehouse(row.id)
        .then((response) => {
          const data = response.data || {};
          const entryList = (data.stkIoBillEntryList || []).map((item) => ({
            ...item,
            materialCode: (item.material && item.material.code) || item.materialCode || "--",
            materialName: (item.material && item.material.name) || item.materialName || "--",
            materialSpeci: (item.material && item.material.speci) || item.materialSpeci || "--",
            materialModel: (item.material && item.material.model) || item.materialModel || "--",
            unitName: (item.material && item.material.fdUnit && item.material.fdUnit.unitName) || item.unitName || "--",
            factoryName: (item.material && item.material.fdFactory && item.material.fdFactory.factoryName) || item.factoryName || "--",
            supplierName: (item.material && item.material.supplier && item.material.supplier.name) || (item.supplier && item.supplier.name) || item.supplierName || "--",
            registerNo: (item.material && item.material.registerNo) || item.registerNo || "--",
            warehouseCategoryName: (item.material && item.material.fdWarehouseCategory && item.material.fdWarehouseCategory.warehouseCategoryName) || item.warehouseCategoryName || "--"
          }));
          this.detailForm = {
            id: data.id,
            billNo: data.billNo || "--",
            supplierName: (data.supplier && data.supplier.name) || data.supplierName || "--",
            warehouseName: (data.warehouse && data.warehouse.name) || data.warehouseName || "--",
            createrName: (data.creater && data.creater.nickName) || (data.creater && data.creater.userName) || data.createrName || "--",
            billDate: data.billDate ? parseTime(data.billDate, "{y}-{m}-{d}") : "--",
            totalAmount: data.totalAmount != null ? this.formatAmount(data.totalAmount) : "--",
            invoiceNumber: data.invoiceNumber || "--",
            invoiceAmount: data.invoiceAmount != null ? this.formatAmount(data.invoiceAmount) : "--",
            invoiceTime: data.invoiceTime ? parseTime(data.invoiceTime, "{y}-{m}-{d}") : "--",
            stkIoBillEntryList: entryList
          };
          this.detailDialogVisible = true;
        })
        .catch((error) => {
          console.error("获取入库单详情失败:", error);
          this.$modal.msgError("获取入库单详情失败");
        });
    },
    closeDetailView() {
      this.detailDialogVisible = false;
      this.detailForm = {
        id: null,
        billNo: "",
        supplierName: "",
        warehouseName: "",
        createrName: "",
        billDate: "",
        totalAmount: "",
        invoiceNumber: "",
        invoiceAmount: "",
        invoiceTime: "",
        stkIoBillEntryList: []
      };
    },
    loadUserOptions() {
      listUserAll({})
        .then((res) => {
          this.userOptions = res.rows || res.data || [];
        })
        .catch(() => {
          this.userOptions = [];
        });
    },
    handleTransfer() {
      const rows = Object.keys(this.selectedRowMap || {}).map((key) => this.selectedRowMap[key]).filter(Boolean);
      if (!rows.length) {
        this.$modal.msgWarning("请先选择要移交的发票");
        return;
      }
      const currentUserId = this.$store.getters && this.$store.getters.userId != null
        ? String(this.$store.getters.userId)
        : "";
      this.transferTargetRows = rows;
      this.transferBillNos = rows.map((r) => r.billNo || r.invoiceNo || r.id).filter(Boolean);
      this.transferForm = {
        transferUserKey: currentUserId,
        transferDate: parseTime(new Date(), "{y}-{m}-{d}"),
        transferStatus: 1
      };
      this.transferDialogVisible = true;
    },
    submitTransferForm(payload) {
      const rows = this.transferTargetRows || [];
      if (!rows.length) {
        this.$modal.msgWarning("请先选择要移交的发票");
        return;
      }
      const transferStatus = payload && payload.transferStatus != null ? Number(payload.transferStatus) : 1;
      const transferBy = (payload && payload.transferBy) || "";
      const transferByName = (payload && payload.transferByName) || "";
      const transferDate = (payload && payload.transferDate) || parseTime(new Date(), "{y}-{m}-{d}");
      this.transferring = true;
      const tasks = rows.map((row) =>
        getInWarehouse(row.id).then((response) => {
          const formData = response.data || {};
          formData.stkIoBillEntryList = null;
          formData.transferStatus = transferStatus;
          formData.transferBy = transferBy;
          formData.transferByName = transferByName;
          formData.transferDate = transferDate;
          return updateWarehouse(formData);
        })
      );
      Promise.all(tasks)
        .then(() => {
          this.$modal.msgSuccess("移交成功");
          this.transferDialogVisible = false;
          this.transferTargetRows = [];
          this.transferBillNos = [];
          if (this.$refs.applyMainTable) this.$refs.applyMainTable.clearSelection();
          this.selectedRowMap = {};
          this.ids = [];
          this.multiple = true;
          this.single = true;
          this.selectedRow = null;
          this.getList();
        })
        .catch((error) => {
          console.error("移交失败:", error);
          const msg = (error && (error.msg || error.message)) || "移交失败";
          this.$modal.msgError(msg);
        })
        .finally(() => {
          this.transferring = false;
        });
    },
    resetQuery() {
      this.queryParams.invoiceNo = undefined;
      this.queryParams.billNo = undefined;
      this.queryParams.warehouseId = undefined;
      this.queryParams.supplierId = undefined;
      this.queryParams.transferStatus = undefined;
      this.queryParams.dateQueryType = "invoice";
      this.queryParams.beginDate = undefined;
      this.queryParams.endDate = undefined;
      this.queryParams.reviewedOnly = 1;
      this.handleQuery();
    }
  }
};
</script>

<style lang="scss">
html body .app-container.finance-invoice-page .apply-main-table td.apply-col-warehouse.el-table__cell > .cell,
html body .app-container.finance-invoice-page .apply-main-table .el-table__body td.apply-col-warehouse > .cell,
html body .app-container.finance-invoice-page .apply-main-table td.apply-col-supplier.el-table__cell > .cell,
html body .app-container.finance-invoice-page .apply-main-table .el-table__body td.apply-col-supplier > .cell,
html body .app-container.finance-invoice-page .apply-main-table td.apply-col-billno.el-table__cell > .cell,
html body .app-container.finance-invoice-page .apply-main-table .el-table__body td.apply-col-billno > .cell {
  justify-content: flex-start !important;
  text-align: left !important;
}

html body .app-container.finance-invoice-page .apply-main-table th.apply-index-col,
html body .app-container.finance-invoice-page .apply-main-table td.apply-index-col {
  position: sticky !important;
  left: 55px !important;
  z-index: 3;
  box-sizing: border-box !important;
  width: 55px !important;
  min-width: 55px !important;
  max-width: 55px !important;
}

html body .app-container.finance-invoice-page .apply-main-table td.apply-index-col {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

html body .app-container.finance-invoice-page .apply-main-table th.apply-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

html body .app-container.finance-invoice-page .apply-main-table .el-table__body tr.el-table__row--striped td.apply-index-col {
  background-color: #fafafa !important;
}

html body .app-container.finance-invoice-page .apply-main-table .el-table__body tr:hover > td.apply-index-col {
  background-color: #d6ebff !important;
}

html body .app-container.finance-invoice-page .apply-main-table .el-table__body tr.apply-row-selected > td.apply-index-col {
  background-color: #b8daff !important;
}

html body .app-container.finance-invoice-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.apply-index-col {
  background-color: #a0cbff !important;
}
</style>
